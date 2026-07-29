import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";
import { UserRecord } from "../types/user";
import { hashPassword } from "../utils/password";

interface CreateUserInput {
  email: string;
  username: string;
  password: string;
  displayName: string;
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const result = await pool.query<UserRecord>(
    "SELECT * FROM users WHERE email = $1 AND deleted_at IS NULL",
    [email]
  );
  return result.rows[0] ?? null;
}

export async function findUserByUsername(username: string): Promise<UserRecord | null> {
  const result = await pool.query<UserRecord>(
    "SELECT * FROM users WHERE username = $1 AND deleted_at IS NULL",
    [username]
  );
  return result.rows[0] ?? null;
}

export async function findUserById(id: string): Promise<UserRecord | null> {
  const result = await pool.query<UserRecord>(
    "SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL",
    [id]
  );
  return result.rows[0] ?? null;
}

export async function createUser(input: CreateUserInput): Promise<UserRecord> {
  const existingEmail = await findUserByEmail(input.email);
  if (existingEmail) {
    throw new AppError("Email is already registered", 409, "EMAIL_TAKEN");
  }

  const existingUsername = await findUserByUsername(input.username);
  if (existingUsername) {
    throw new AppError("Username is already taken", 409, "USERNAME_TAKEN");
  }

  const passwordHash = await hashPassword(input.password);

  const result = await pool.query<UserRecord>(
    `INSERT INTO users (email, username, password_hash, display_name)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [input.email, input.username, passwordHash, input.displayName]
  );

  return result.rows[0];
}

interface UpdateProfileInput {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<UserRecord> {
  const fields: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (input.displayName !== undefined) {
    fields.push(`display_name = $${paramIndex++}`);
    values.push(input.displayName);
  }
  if (input.bio !== undefined) {
    fields.push(`bio = $${paramIndex++}`);
    values.push(input.bio);
  }
  if (input.avatarUrl !== undefined) {
    fields.push(`avatar_url = $${paramIndex++}`);
    values.push(input.avatarUrl || null);
  }

  if (fields.length === 0) {
    const current = await findUserById(userId);
    if (!current) {
      throw new AppError("User not found", 404, "NOT_FOUND");
    }
    return current;
  }

  values.push(userId);

  const result = await pool.query<UserRecord>(
    `UPDATE users SET ${fields.join(", ")} WHERE id = $${paramIndex} AND deleted_at IS NULL RETURNING *`,
    values
  );

  if (result.rows.length === 0) {
    throw new AppError("User not found", 404, "NOT_FOUND");
  }

  return result.rows[0];
}

export interface CreatorProfileStats {
  followersCount: number;
  followingCount: number;
  publishedSkillsCount: number;
  averageRating: number;
  totalDownloads: number;
}

/**
 * Aggregate stats shown on a creator's public profile (PRD Section 20:
 * Followers, Following, Published Skills, Average Rating, Total Downloads).
 * Wallet Summary (PRD Section 29) is intentionally NOT included here since
 * this is a *public* profile endpoint — financial data stays on the
 * authenticated /users/me and /wallet/me endpoints. See Engineering Report.
 */
export async function getCreatorProfileStats(userId: string): Promise<CreatorProfileStats> {
  const [followCounts, skillStats] = await Promise.all([
    pool.query<{ followers: string; following: string }>(
      `SELECT
         (SELECT COUNT(*) FROM follows WHERE followed_id = $1) AS followers,
         (SELECT COUNT(*) FROM follows WHERE follower_id = $1) AS following`,
      [userId]
    ),
    pool.query<{ published_count: string; total_downloads: string; avg_rating: string | null }>(
      `SELECT
         COUNT(*) FILTER (WHERE s.status = 'published') AS published_count,
         COALESCE(SUM(s.download_count), 0) AS total_downloads,
         (SELECT AVG(r.rating) FROM reviews r
          JOIN skills s2 ON s2.id = r.skill_id
          WHERE s2.creator_id = $1) AS avg_rating
       FROM skills s
       WHERE s.creator_id = $1 AND s.deleted_at IS NULL`,
      [userId]
    ),
  ]);

  return {
    followersCount: Number(followCounts.rows[0].followers),
    followingCount: Number(followCounts.rows[0].following),
    publishedSkillsCount: Number(skillStats.rows[0].published_count),
    averageRating: skillStats.rows[0].avg_rating ? Number(skillStats.rows[0].avg_rating) : 0,
    totalDownloads: Number(skillStats.rows[0].total_downloads),
  };
}
