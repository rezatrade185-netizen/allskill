import { pool } from "../database/pool";
import { getSetting } from "./settings.service";
import { SkillWithRelations } from "../types/skill";

// "Recent" window for Trending inputs. The PRD requires the scoring
// weights to be configurable but does not specify a window length, so
// this is a fixed constant rather than an extra invented setting.
const TRENDING_WINDOW_DAYS = 30;

async function getWeight(key: string, fallback: number): Promise<number> {
  const raw = await getSetting(key);
  const value = raw !== null ? Number(raw) : NaN;
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Trending (PRD Section 22): a weighted score over recent downloads,
 * recent sales, and recent ratings — never total downloads alone. Weights
 * are admin-configurable via the settings table (deterministic, no AI).
 */
export async function getTrendingSkills(limit: number): Promise<SkillWithRelations[]> {
  const [downloadWeight, salesWeight, ratingWeight] = await Promise.all([
    getWeight("trending_download_weight", 1),
    getWeight("trending_sales_weight", 5),
    getWeight("trending_rating_weight", 2),
  ]);

  const result = await pool.query<SkillWithRelations & { trending_score: string }>(
    `
    SELECT s.*, p.name AS platform_name, c.name AS category_name,
           u.username AS creator_username, u.display_name AS creator_display_name,
           COALESCE(rv.avg_rating, 0)::float AS average_rating,
           COALESCE(rv.review_count, 0)::int AS review_count,
           (
             COALESCE(dl.recent_downloads, 0) * $1
             + COALESCE(sl.recent_sales, 0) * $2
             + COALESCE(rv.recent_avg_rating, 0) * $3
           ) AS trending_score
    FROM skills s
    JOIN platforms p ON p.id = s.platform_id
    JOIN categories c ON c.id = s.category_id
    JOIN users u ON u.id = s.creator_id
    LEFT JOIN (
      SELECT skill_id, AVG(rating) AS avg_rating, COUNT(*) AS review_count,
             AVG(rating) FILTER (WHERE created_at >= NOW() - INTERVAL '${TRENDING_WINDOW_DAYS} days') AS recent_avg_rating
      FROM reviews
      GROUP BY skill_id
    ) rv ON rv.skill_id = s.id
    LEFT JOIN (
      SELECT skill_id, COUNT(*) AS recent_downloads
      FROM skill_downloads
      WHERE downloaded_at >= NOW() - INTERVAL '${TRENDING_WINDOW_DAYS} days'
      GROUP BY skill_id
    ) dl ON dl.skill_id = s.id
    LEFT JOIN (
      SELECT skill_id, COUNT(*) AS recent_sales
      FROM purchases
      WHERE payment_status = 'completed' AND created_at >= NOW() - INTERVAL '${TRENDING_WINDOW_DAYS} days'
      GROUP BY skill_id
    ) sl ON sl.skill_id = s.id
    WHERE s.deleted_at IS NULL AND s.status = 'published'
    ORDER BY trending_score DESC, s.created_at DESC
    LIMIT $4
    `,
    [downloadWeight, salesWeight, ratingWeight, limit]
  );

  return result.rows;
}
