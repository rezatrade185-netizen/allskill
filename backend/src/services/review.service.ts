import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";
import { findSkillByIdAnyStatus, hasUserDownloadedSkill } from "./skill.service";
import { hasCompletedPurchase } from "./purchase.service";

export interface ReviewRecord {
  id: string;
  skill_id: string;
  reviewer_id: string;
  rating: number;
  comment: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ReviewWithReviewer extends ReviewRecord {
  reviewer_username: string;
  reviewer_display_name: string;
}

export interface PublicReview {
  id: string;
  skillId: string;
  reviewer: { id: string; username: string; displayName: string };
  rating: number;
  comment: string | null;
  createdAt: Date;
}

function toPublicReview(row: ReviewWithReviewer): PublicReview {
  return {
    id: row.id,
    skillId: row.skill_id,
    reviewer: {
      id: row.reviewer_id,
      username: row.reviewer_username,
      displayName: row.reviewer_display_name,
    },
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
  };
}

/**
 * Eligibility (PRD Section 19): Paid Skills require a verified purchase;
 * Free Skills require a logged download; creators can never review their
 * own Skill.
 */
export async function assertCanReview(userId: string, skillId: string): Promise<void> {
  const skill = await findSkillByIdAnyStatus(skillId);
  if (!skill) {
    throw new AppError("Skill not found", 404, "NOT_FOUND");
  }
  if (skill.creator_id === userId) {
    throw new AppError("You cannot review your own Skill", 403, "CANNOT_REVIEW_OWN_SKILL");
  }

  const eligible = skill.is_free
    ? await hasUserDownloadedSkill(userId, skillId)
    : await hasCompletedPurchase(userId, skillId);

  if (!eligible) {
    throw new AppError(
      skill.is_free
        ? "You must download this Skill before reviewing it"
        : "You must purchase this Skill before reviewing it",
      403,
      "NOT_ELIGIBLE_TO_REVIEW"
    );
  }
}

export async function createOrUpdateReview(
  userId: string,
  skillId: string,
  rating: number,
  comment: string | undefined
): Promise<PublicReview> {
  await assertCanReview(userId, skillId);

  const result = await pool.query<ReviewRecord>(
    `INSERT INTO reviews (skill_id, reviewer_id, rating, comment)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (skill_id, reviewer_id)
     DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment
     RETURNING *`,
    [skillId, userId, rating, comment ?? null]
  );

  const review = result.rows[0];
  const withReviewer = await pool.query<ReviewWithReviewer>(
    `SELECT r.*, u.username AS reviewer_username, u.display_name AS reviewer_display_name
     FROM reviews r JOIN users u ON u.id = r.reviewer_id
     WHERE r.id = $1`,
    [review.id]
  );

  return toPublicReview(withReviewer.rows[0]);
}

export async function listReviewsForSkill(skillId: string): Promise<PublicReview[]> {
  const result = await pool.query<ReviewWithReviewer>(
    `SELECT r.*, u.username AS reviewer_username, u.display_name AS reviewer_display_name
     FROM reviews r JOIN users u ON u.id = r.reviewer_id
     WHERE r.skill_id = $1
     ORDER BY r.created_at DESC`,
    [skillId]
  );
  return result.rows.map(toPublicReview);
}

export async function listReviewsByUser(userId: string): Promise<PublicReview[]> {
  const result = await pool.query<ReviewWithReviewer>(
    `SELECT r.*, u.username AS reviewer_username, u.display_name AS reviewer_display_name
     FROM reviews r JOIN users u ON u.id = r.reviewer_id
     WHERE r.reviewer_id = $1
     ORDER BY r.created_at DESC`,
    [userId]
  );
  return result.rows.map(toPublicReview);
}
