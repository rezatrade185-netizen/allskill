import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";

export interface AdminUserRow {
  id: string;
  email: string;
  username: string;
  display_name: string;
  is_admin: boolean;
  deleted_at: Date | null;
  created_at: Date;
}

export interface AdminUserListResult {
  users: AdminUserRow[];
  total: number;
}

export async function listUsersForAdmin(
  page: number,
  pageSize: number,
  search?: string
): Promise<AdminUserListResult> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (search) {
    conditions.push(`(email ILIKE $${i} OR username ILIKE $${i})`);
    values.push(`%${search}%`);
    i++;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * pageSize;

  const countResult = await pool.query<{ count: string }>(
    `SELECT COUNT(*) FROM users ${whereClause}`,
    values
  );
  const dataResult = await pool.query<AdminUserRow>(
    `SELECT id, email, username, display_name, is_admin, deleted_at, created_at
     FROM users ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${i} OFFSET $${i + 1}`,
    [...values, pageSize, offset]
  );

  return { users: dataResult.rows, total: Number(countResult.rows[0].count) };
}

/**
 * "Manage users" (PRD Section 32). No explicit ban/delete workflow is
 * defined by the PRD, so this reuses the existing soft-delete column
 * (users.deleted_at, present since Sprint 1) as a deactivation flag:
 * a deactivated user can no longer log in (findUserByEmail already
 * filters deleted_at IS NULL) but their historical data (Skills,
 * purchases, reviews) is preserved untouched.
 */
export async function setUserDeactivated(userId: string, deactivated: boolean): Promise<void> {
  const result = await pool.query(
    `UPDATE users SET deleted_at = $1 WHERE id = $2`,
    [deactivated ? new Date() : null, userId]
  );
  if (result.rowCount === 0) {
    throw new AppError("User not found", 404, "NOT_FOUND");
  }
}

// --- Skill moderation (PRD Section 32: "manage Skills") ---

export interface AdminSkillRow {
  id: string;
  title: string;
  status: string;
  is_free: boolean;
  price_amount: string;
  price_currency: string;
  download_count: number;
  deleted_at: Date | null;
  created_at: Date;
  creator_username: string;
  platform_name: string;
  category_name: string;
}

export interface AdminSkillListResult {
  skills: AdminSkillRow[];
  total: number;
}

export async function listSkillsForAdmin(
  page: number,
  pageSize: number,
  search?: string
): Promise<AdminSkillListResult> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (search) {
    conditions.push(`s.title ILIKE $${i}`);
    values.push(`%${search}%`);
    i++;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * pageSize;

  const countResult = await pool.query<{ count: string }>(
    `SELECT COUNT(*) FROM skills s ${whereClause}`,
    values
  );
  const dataResult = await pool.query<AdminSkillRow>(
    `SELECT s.id, s.title, s.status, s.is_free, s.price_amount, s.price_currency,
            s.download_count, s.deleted_at, s.created_at,
            u.username AS creator_username, p.name AS platform_name, c.name AS category_name
     FROM skills s
     JOIN users u ON u.id = s.creator_id
     JOIN platforms p ON p.id = s.platform_id
     JOIN categories c ON c.id = s.category_id
     ${whereClause}
     ORDER BY s.created_at DESC
     LIMIT $${i} OFFSET $${i + 1}`,
    [...values, pageSize, offset]
  );

  return { skills: dataResult.rows, total: Number(countResult.rows[0].count) };
}

/** Administrator override of a Skill's publish status — bypasses the ownership check that PATCH /skills/:id enforces. */
export async function adminSetSkillStatus(
  skillId: string,
  status: "published" | "unpublished"
): Promise<void> {
  const result = await pool.query("UPDATE skills SET status = $1 WHERE id = $2", [status, skillId]);
  if (result.rowCount === 0) {
    throw new AppError("Skill not found", 404, "NOT_FOUND");
  }
}

/** Soft-delete for severe moderation cases. Purchase/review history is preserved untouched. */
export async function adminSoftDeleteSkill(skillId: string): Promise<void> {
  const result = await pool.query(
    "UPDATE skills SET deleted_at = NOW(), status = 'unpublished' WHERE id = $1 AND deleted_at IS NULL",
    [skillId]
  );
  if (result.rowCount === 0) {
    throw new AppError("Skill not found", 404, "NOT_FOUND");
  }
}

// --- Duplicate review queue (PRD Section 32 + Section 17) ---

export interface DuplicateFlagRow {
  id: string;
  skill_id: string;
  skill_title: string;
  similar_skill_id: string;
  similar_skill_title: string;
  similarity_score: string;
  status: string;
  created_at: Date;
}

export async function listDuplicateFlags(status?: string): Promise<DuplicateFlagRow[]> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  if (status) {
    conditions.push("df.status = $1");
    values.push(status);
  }
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await pool.query<DuplicateFlagRow>(
    `SELECT df.id, df.skill_id, s1.title AS skill_title,
            df.similar_skill_id, s2.title AS similar_skill_title,
            df.similarity_score, df.status, df.created_at
     FROM duplicate_flags df
     JOIN skills s1 ON s1.id = df.skill_id
     JOIN skills s2 ON s2.id = df.similar_skill_id
     ${whereClause}
     ORDER BY df.created_at DESC`,
    values
  );
  return result.rows;
}

export async function resolveDuplicateFlag(
  flagId: string,
  status: "reviewed_ok" | "reviewed_duplicate"
): Promise<void> {
  const result = await pool.query("UPDATE duplicate_flags SET status = $1 WHERE id = $2", [
    status,
    flagId,
  ]);
  if (result.rowCount === 0) {
    throw new AppError("Duplicate flag not found", 404, "NOT_FOUND");
  }
}

// --- Categories & Platforms (PRD Section 32: "manage categories" / "manage supported platforms") ---

export interface CatalogRow {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
}

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function listCatalog(table: "categories" | "platforms"): Promise<CatalogRow[]> {
  const result = await pool.query<CatalogRow>(
    `SELECT id, name, slug, is_active FROM ${table} ORDER BY name`
  );
  return result.rows;
}

function singular(table: "categories" | "platforms"): string {
  return table === "categories" ? "category" : "platform";
}

export async function createCatalogEntry(
  table: "categories" | "platforms",
  name: string
): Promise<CatalogRow> {
  const slug = slugify(name);
  const existing = await pool.query(`SELECT 1 FROM ${table} WHERE name = $1 OR slug = $2`, [
    name,
    slug,
  ]);
  if ((existing.rowCount ?? 0) > 0) {
    throw new AppError(`A ${singular(table)} with that name already exists`, 409, "DUPLICATE");
  }

  const result = await pool.query<CatalogRow>(
    `INSERT INTO ${table} (name, slug) VALUES ($1, $2) RETURNING id, name, slug, is_active`,
    [name, slug]
  );
  return result.rows[0];
}

export async function setCatalogEntryActive(
  table: "categories" | "platforms",
  id: string,
  isActive: boolean
): Promise<void> {
  const result = await pool.query(`UPDATE ${table} SET is_active = $1 WHERE id = $2`, [
    isActive,
    id,
  ]);
  if (result.rowCount === 0) {
    throw new AppError(`${singular(table)[0].toUpperCase()}${singular(table).slice(1)} not found`, 404, "NOT_FOUND");
  }
}

// --- Marketplace Statistics (PRD Section 32) ---

export interface MarketplaceStats {
  totalUsers: number;
  totalSkills: number;
  publishedSkills: number;
  totalPurchases: number;
  totalRevenue: { usd: number; irt: number };
  totalCommission: { usd: number; irt: number };
  pendingWithdrawals: number;
  pendingDuplicateFlags: number;
}

export async function getMarketplaceStats(): Promise<MarketplaceStats> {
  const [users, skills, purchases, withdrawals, flags] = await Promise.all([
    pool.query<{ count: string }>("SELECT COUNT(*) FROM users WHERE deleted_at IS NULL"),
    pool.query<{ total: string; published: string }>(
      `SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'published') AS published
       FROM skills WHERE deleted_at IS NULL`
    ),
    pool.query<{
      count: string;
      revenue_usd: string | null;
      revenue_irt: string | null;
      commission_usd: string | null;
      commission_irt: string | null;
    }>(
      `SELECT COUNT(*) AS count,
              SUM(sale_price_amount) FILTER (WHERE sale_price_currency = 'USD') AS revenue_usd,
              SUM(sale_price_amount) FILTER (WHERE sale_price_currency = 'IRT') AS revenue_irt,
              SUM(commission_amount) FILTER (WHERE sale_price_currency = 'USD') AS commission_usd,
              SUM(commission_amount) FILTER (WHERE sale_price_currency = 'IRT') AS commission_irt
       FROM purchases WHERE payment_status = 'completed'`
    ),
    pool.query<{ count: string }>("SELECT COUNT(*) FROM withdrawal_requests WHERE status = 'pending'"),
    pool.query<{ count: string }>("SELECT COUNT(*) FROM duplicate_flags WHERE status = 'pending_review'"),
  ]);

  return {
    totalUsers: Number(users.rows[0].count),
    totalSkills: Number(skills.rows[0].total),
    publishedSkills: Number(skills.rows[0].published),
    totalPurchases: Number(purchases.rows[0].count),
    totalRevenue: {
      usd: Number(purchases.rows[0].revenue_usd ?? 0),
      irt: Number(purchases.rows[0].revenue_irt ?? 0),
    },
    totalCommission: {
      usd: Number(purchases.rows[0].commission_usd ?? 0),
      irt: Number(purchases.rows[0].commission_irt ?? 0),
    },
    pendingWithdrawals: Number(withdrawals.rows[0].count),
    pendingDuplicateFlags: Number(flags.rows[0].count),
  };
}

// --- Reviews (PRD Section 32: "Reviews") ---

export async function adminDeleteReview(reviewId: string): Promise<void> {
  const result = await pool.query("DELETE FROM reviews WHERE id = $1", [reviewId]);
  if (result.rowCount === 0) {
    throw new AppError("Review not found", 404, "NOT_FOUND");
  }
}
