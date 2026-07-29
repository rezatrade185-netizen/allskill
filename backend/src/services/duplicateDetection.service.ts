import { PoolClient } from "pg";
import { AppError } from "../middleware/error.middleware";
import { jaccardSimilarity } from "../utils/fileHash";

const STAGE_3_SIMILARITY_THRESHOLD = 0.85;

interface ExistingSkillRow {
  id: string;
  file_hash: string;
  normalized_hash: string;
}

/**
 * Stage 1 & 2 — exact and normalized-hash duplicate check, scoped to the
 * same creator only. Exact duplicates from the same creator are rejected
 * automatically. Duplicates from different creators are never auto-rejected.
 *
 * Runs on the caller's transaction client so it is part of the same
 * atomic createSkill operation.
 */
export async function checkSameCreatorDuplicate(
  client: PoolClient,
  creatorId: string,
  fileHash: string,
  normalizedHash: string
): Promise<void> {
  const result = await client.query<ExistingSkillRow>(
    `SELECT id, file_hash, normalized_hash FROM skills
     WHERE creator_id = $1 AND deleted_at IS NULL
       AND (file_hash = $2 OR normalized_hash = $3)`,
    [creatorId, fileHash, normalizedHash]
  );

  if (result.rows.length > 0) {
    throw new AppError(
      "You have already uploaded an identical Skill file.",
      409,
      "DUPLICATE_SKILL"
    );
  }
}

interface CandidateSkillRow {
  id: string;
  file_path: string;
}

/**
 * Stage 3 — similarity checking, scoped ONLY to the same platform + category
 * (never compares against the entire marketplace). Suspicious matches create
 * a Duplicate Flag for manual review instead of blocking the upload.
 *
 * Runs on the caller's transaction client so it is part of the same
 * atomic createSkill operation.
 */
export async function flagSimilarSkills(
  client: PoolClient,
  newSkillId: string,
  platformId: string,
  categoryId: string,
  newContent: string,
  readFile: (filePath: string) => Promise<string>
): Promise<void> {
  const candidates = await client.query<CandidateSkillRow>(
    `SELECT id, file_path FROM skills
     WHERE platform_id = $1 AND category_id = $2 AND id != $3 AND deleted_at IS NULL`,
    [platformId, categoryId, newSkillId]
  );

  for (const candidate of candidates.rows) {
    let candidateContent: string;
    try {
      candidateContent = await readFile(candidate.file_path);
    } catch (err) {
      // A candidate's file being unreadable must never block a new,
      // otherwise-valid upload — skip that comparison and continue.
      console.error(`Duplicate check: could not read ${candidate.file_path}`, err);
      continue;
    }

    const similarity = jaccardSimilarity(newContent, candidateContent);

    if (similarity >= STAGE_3_SIMILARITY_THRESHOLD) {
      await client.query(
        `INSERT INTO duplicate_flags (skill_id, similar_skill_id, similarity_score)
         VALUES ($1, $2, $3)`,
        [newSkillId, candidate.id, similarity]
      );
    }
  }
}
