import fs from "fs/promises";
import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";
import { CreateSkillInput, SearchSkillsInput } from "../validators/skill.validator";
import { SkillWithRelations } from "../types/skill";
import { categoryExists, platformExists } from "./lookup.service";
import { getUsdToIrtRate } from "./settings.service";
import { validatePriceRange } from "../utils/pricing";
import { normalizeMarkdown, sha256 } from "../utils/fileHash";
import { runRuleEngine, RuleWarning } from "./ruleEngine.service";
import { checkSameCreatorDuplicate, flagSimilarSkills } from "./duplicateDetection.service";
import { readSkillMarkdown, saveCoverImage, saveSkillMarkdown } from "../utils/storage";

const SKILL_SELECT = `
  SELECT s.*, p.name AS platform_name, c.name AS category_name,
         u.username AS creator_username, u.display_name AS creator_display_name,
         COALESCE(r.avg_rating, 0)::float AS average_rating,
         COALESCE(r.review_count, 0)::int AS review_count
  FROM skills s
  JOIN platforms p ON p.id = s.platform_id
  JOIN categories c ON c.id = s.category_id
  JOIN users u ON u.id = s.creator_id
  LEFT JOIN (
    SELECT skill_id, AVG(rating) AS avg_rating, COUNT(*) AS review_count
    FROM reviews
    GROUP BY skill_id
  ) r ON r.skill_id = s.id
`;

interface CreateSkillFiles {
  markdownBuffer: Buffer;
  markdownFileName: string;
  coverImageBuffer?: Buffer;
  coverImageOriginalName?: string;
}

export interface CreateSkillResult {
  skill: SkillWithRelations;
  warnings: RuleWarning[];
}

/** Best-effort cleanup so a rolled-back upload doesn't leave orphan files on disk. */
async function deleteFileQuietly(filePath: string | null): Promise<void> {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (err) {
    console.error(`Cleanup: failed to remove orphaned file ${filePath}`, err);
  }
}

export async function createSkill(
  creatorId: string,
  input: CreateSkillInput,
  files: CreateSkillFiles
): Promise<CreateSkillResult> {
  if (!(await platformExists(input.platformId))) {
    throw new AppError("Invalid platform", 400, "INVALID_PLATFORM");
  }
  if (!(await categoryExists(input.categoryId))) {
    throw new AppError("Invalid category", 400, "INVALID_CATEGORY");
  }
  if (input.fulfillsRequestId) {
    const requestExists = await pool.query(
      "SELECT 1 FROM skill_requests WHERE id = $1",
      [input.fulfillsRequestId]
    );
    if ((requestExists.rowCount ?? 0) === 0) {
      throw new AppError("Skill Request not found", 400, "INVALID_SKILL_REQUEST");
    }
  }

  const markdownContent = files.markdownBuffer.toString("utf-8");

  // Rule Engine (PRD Section 18) — blocking errors vs. non-blocking warnings
  const ruleResult = runRuleEngine({
    fileName: files.markdownFileName,
    fileSizeBytes: files.markdownBuffer.byteLength,
    markdownContent,
    description: input.description,
  });

  if (ruleResult.errors.length > 0) {
    throw new AppError(ruleResult.errors.map((e) => e.message).join(" "), 400, "RULE_VIOLATION");
  }

  // Pricing validation (PRD Section 9) — skipped for Free Skills
  if (!input.isFree) {
    const rate = await getUsdToIrtRate();
    validatePriceRange(input.priceAmount, input.priceCurrency, rate);
  }

  const fileHash = sha256(markdownContent);
  const normalizedHash = sha256(normalizeMarkdown(markdownContent));

  // Everything below has a side effect (a DB row or a file on disk), so it
  // all runs as one atomic unit: any failure — duplicate detection, either
  // file save, the insert, or Stage 3 flagging — rolls back the DB writes
  // and removes any file already written, leaving no orphan Skill rows.
  const client = await pool.connect();
  let savedMarkdownPath: string | null = null;
  let savedCoverPath: string | null = null;

  try {
    await client.query("BEGIN");

    // Duplicate Detection Stage 1 & 2 — same creator only, auto-reject
    await checkSameCreatorDuplicate(client, creatorId, fileHash, normalizedHash);

    const { filePath } = await saveSkillMarkdown(markdownContent);
    savedMarkdownPath = filePath;

    let coverImageUrl: string | null = null;
    if (files.coverImageBuffer && files.coverImageOriginalName) {
      const { url, filePath: coverPath } = await saveCoverImage(
        files.coverImageBuffer,
        files.coverImageOriginalName
      );
      coverImageUrl = url;
      savedCoverPath = coverPath;
    }

    const result = await client.query<{ id: string }>(
      `INSERT INTO skills (
         creator_id, title, description, cover_image_url, platform_id, category_id,
         license, is_free, price_amount, price_currency,
         current_version, release_notes, update_policy,
         file_path, file_hash, normalized_hash, file_size_bytes, fulfills_request_id
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       RETURNING id`,
      [
        creatorId,
        input.title,
        input.description,
        coverImageUrl,
        input.platformId,
        input.categoryId,
        input.license,
        input.isFree,
        input.isFree ? 0 : input.priceAmount,
        input.priceCurrency,
        input.currentVersion,
        input.releaseNotes,
        input.updatePolicy,
        filePath,
        fileHash,
        normalizedHash,
        files.markdownBuffer.byteLength,
        input.fulfillsRequestId ?? null,
      ]
    );

    const skillId = result.rows[0].id;

    // PRD Section 24: a Skill fulfilling an open Request moves it to
    // "Fulfilled". Multiple Skills may fulfill the same Request, so this
    // is a one-way transition — later fulfillments don't change the status.
    if (input.fulfillsRequestId) {
      await client.query(
        "UPDATE skill_requests SET status = 'fulfilled' WHERE id = $1 AND status = 'open'",
        [input.fulfillsRequestId]
      );
    }

    // Duplicate Detection Stage 3 — same platform + category only, flags for review
    await flagSimilarSkills(
      client,
      skillId,
      input.platformId,
      input.categoryId,
      markdownContent,
      readSkillMarkdown
    );

    // Fetch the full record for the response INSIDE the transaction, so
    // even a failure at this last step rolls back the insert above instead
    // of leaving a committed row the caller never received.
    const skillResult = await client.query<SkillWithRelations>(
      `${SKILL_SELECT} WHERE s.id = $1`,
      [skillId]
    );
    const skill = skillResult.rows[0];
    if (!skill) {
      throw new AppError("Failed to load created Skill", 500, "INTERNAL_ERROR");
    }

    await client.query("COMMIT");

    return { skill, warnings: ruleResult.warnings };
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackErr) {
      console.error("Failed to roll back createSkill transaction", rollbackErr);
    }
    // The DB rows are gone via ROLLBACK; also remove any file already
    // written to disk so no orphan file is left behind either.
    await deleteFileQuietly(savedMarkdownPath);
    await deleteFileQuietly(savedCoverPath);
    throw err;
  } finally {
    client.release();
  }
}

export async function findSkillById(id: string): Promise<SkillWithRelations | null> {
  const result = await pool.query<SkillWithRelations>(
    `${SKILL_SELECT} WHERE s.id = $1 AND s.deleted_at IS NULL AND s.status = 'published'`,
    [id]
  );
  return result.rows[0] ?? null;
}

/** Same as findSkillById but ignores publish status — used for authorization checks like download. */
export async function findSkillByIdAnyStatus(id: string): Promise<SkillWithRelations | null> {
  const result = await pool.query<SkillWithRelations>(
    `${SKILL_SELECT} WHERE s.id = $1 AND s.deleted_at IS NULL`,
    [id]
  );
  return result.rows[0] ?? null;
}

export interface SearchSkillsResult {
  skills: SkillWithRelations[];
  total: number;
  page: number;
  pageSize: number;
}

export async function searchSkills(filters: SearchSkillsInput): Promise<SearchSkillsResult> {
  const conditions: string[] = ["s.deleted_at IS NULL", "s.status = 'published'"];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (filters.q) {
    conditions.push(`(s.title ILIKE $${paramIndex} OR s.description ILIKE $${paramIndex})`);
    values.push(`%${filters.q}%`);
    paramIndex++;
  }
  if (filters.platform) {
    conditions.push(`p.slug = $${paramIndex}`);
    values.push(filters.platform);
    paramIndex++;
  }
  if (filters.category) {
    conditions.push(`c.slug = $${paramIndex}`);
    values.push(filters.category);
    paramIndex++;
  }
  if (filters.creator) {
    conditions.push(`u.username = $${paramIndex}`);
    values.push(filters.creator);
    paramIndex++;
  }
  if (filters.pricing === "free") {
    conditions.push(`s.is_free = TRUE`);
  } else if (filters.pricing === "paid") {
    conditions.push(`s.is_free = FALSE`);
  }
  if (filters.currency) {
    conditions.push(`s.price_currency = $${paramIndex}`);
    values.push(filters.currency);
    paramIndex++;
  }
  if (filters.minPrice !== undefined) {
    conditions.push(`s.price_amount >= $${paramIndex}`);
    values.push(filters.minPrice);
    paramIndex++;
  }
  if (filters.maxPrice !== undefined) {
    conditions.push(`s.price_amount <= $${paramIndex}`);
    values.push(filters.maxPrice);
    paramIndex++;
  }

  const whereClause = conditions.join(" AND ");
  const offset = (filters.page - 1) * filters.pageSize;

  const countResult = await pool.query<{ count: string }>(
    `SELECT COUNT(*) FROM skills s
     JOIN platforms p ON p.id = s.platform_id
     JOIN categories c ON c.id = s.category_id
     JOIN users u ON u.id = s.creator_id
     WHERE ${whereClause}`,
    values
  );

  const dataResult = await pool.query<SkillWithRelations>(
    `${SKILL_SELECT} WHERE ${whereClause}
     ORDER BY s.created_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...values, filters.pageSize, offset]
  );

  return {
    skills: dataResult.rows,
    total: Number(countResult.rows[0].count),
    page: filters.page,
    pageSize: filters.pageSize,
  };
}

export async function incrementDownloadCount(skillId: string): Promise<void> {
  await pool.query("UPDATE skills SET download_count = download_count + 1 WHERE id = $1", [
    skillId,
  ]);
}

/** Records a per-user download event (Sprint 4: review eligibility + Trending). */
export async function logSkillDownload(userId: string, skillId: string): Promise<void> {
  await pool.query(
    "INSERT INTO skill_downloads (user_id, skill_id) VALUES ($1, $2)",
    [userId, skillId]
  );
}

export async function hasUserDownloadedSkill(userId: string, skillId: string): Promise<boolean> {
  const result = await pool.query(
    "SELECT 1 FROM skill_downloads WHERE user_id = $1 AND skill_id = $2",
    [userId, skillId]
  );
  return (result.rowCount ?? 0) > 0;
}

/** Creator-only edit of a Skill's editable fields (PRD Section 30). */
export interface UpdateSkillInput {
  title?: string;
  description?: string;
  license?: string;
  isFree?: boolean;
  priceAmount?: number;
  priceCurrency?: "USD" | "IRT";
  currentVersion?: string;
  releaseNotes?: string;
  updatePolicy?: string;
  status?: "published" | "unpublished";
}

export async function updateSkill(
  skillId: string,
  creatorId: string,
  input: UpdateSkillInput
): Promise<SkillWithRelations> {
  const existing = await pool.query<{ creator_id: string; is_free: boolean }>(
    "SELECT creator_id, is_free FROM skills WHERE id = $1 AND deleted_at IS NULL",
    [skillId]
  );
  const current = existing.rows[0];
  if (!current) {
    throw new AppError("Skill not found", 404, "NOT_FOUND");
  }
  if (current.creator_id !== creatorId) {
    throw new AppError("You can only edit your own Skills", 403, "FORBIDDEN");
  }

  const willBeFree = input.isFree ?? current.is_free;
  if (!willBeFree && input.priceAmount !== undefined && input.priceCurrency) {
    const rate = await getUsdToIrtRate();
    validatePriceRange(input.priceAmount, input.priceCurrency, rate);
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  const setField = (column: string, value: unknown) => {
    fields.push(`${column} = $${i++}`);
    values.push(value);
  };

  if (input.title !== undefined) setField("title", input.title);
  if (input.description !== undefined) setField("description", input.description);
  if (input.license !== undefined) setField("license", input.license);
  if (input.isFree !== undefined) setField("is_free", input.isFree);
  if (input.priceAmount !== undefined) setField("price_amount", input.isFree ? 0 : input.priceAmount);
  if (input.priceCurrency !== undefined) setField("price_currency", input.priceCurrency);
  if (input.currentVersion !== undefined) setField("current_version", input.currentVersion);
  if (input.releaseNotes !== undefined) setField("release_notes", input.releaseNotes);
  if (input.updatePolicy !== undefined) setField("update_policy", input.updatePolicy);
  if (input.status !== undefined) setField("status", input.status);

  if (fields.length === 0) {
    const skill = await findSkillByIdAnyStatus(skillId);
    if (!skill) throw new AppError("Skill not found", 404, "NOT_FOUND");
    return skill;
  }

  values.push(skillId);
  await pool.query(`UPDATE skills SET ${fields.join(", ")} WHERE id = $${i}`, values);

  const skill = await findSkillByIdAnyStatus(skillId);
  if (!skill) {
    throw new AppError("Skill not found", 404, "NOT_FOUND");
  }
  return skill;
}
