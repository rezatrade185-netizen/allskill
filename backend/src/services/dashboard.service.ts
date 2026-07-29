import { pool } from "../database/pool";
import { toPublicWallet, getOrCreateWallet } from "./wallet.service";
import { listWithdrawalsForUser } from "./withdrawal.service";
import { listSalesAsSeller, listPurchasesAsBuyer } from "./purchase.service";
import { listFollowing } from "./follow.service";
import { listReviewsByUser } from "./review.service";

interface SkillCountsRow {
  published_count: string;
  unpublished_count: string;
  free_count: string;
  paid_count: string;
  total_downloads: string;
}

/**
 * PRD Section 30 — Creator Dashboard. Note: the schema has no separate
 * "draft" concept (Skills are published immediately at upload in Sprint 2,
 * and Sprint 4 adds only publish/unpublish). "Draft Skills" is reported as
 * the count of the creator's unpublished Skills — see Engineering Report.
 */
export async function getCreatorDashboard(userId: string) {
  const countsResult = await pool.query<SkillCountsRow>(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'published') AS published_count,
       COUNT(*) FILTER (WHERE status = 'unpublished') AS unpublished_count,
       COUNT(*) FILTER (WHERE is_free = TRUE) AS free_count,
       COUNT(*) FILTER (WHERE is_free = FALSE) AS paid_count,
       COALESCE(SUM(download_count), 0) AS total_downloads
     FROM skills
     WHERE creator_id = $1 AND deleted_at IS NULL`,
    [userId]
  );
  const counts = countsResult.rows[0];

  const [wallet, withdrawals, sales] = await Promise.all([
    getOrCreateWallet(userId),
    listWithdrawalsForUser(userId),
    listSalesAsSeller(userId),
  ]);

  return {
    skills: {
      published: Number(counts.published_count),
      draft: Number(counts.unpublished_count),
      free: Number(counts.free_count),
      paid: Number(counts.paid_count),
    },
    totalDownloads: Number(counts.total_downloads),
    totalSales: sales.length,
    wallet: toPublicWallet(wallet),
    withdrawalRequests: withdrawals,
    recentOrders: sales.slice(0, 10),
  };
}

/** PRD Section 31 — Buyer Dashboard. "Favorite Skills" is explicitly optional in the PRD and is not built. */
export async function getBuyerDashboard(userId: string) {
  const [purchases, downloadsResult, reviews, following] = await Promise.all([
    listPurchasesAsBuyer(userId),
    pool.query<{ id: string; title: string; downloaded_at: Date }>(
      `SELECT DISTINCT ON (sd.skill_id) s.id, s.title, sd.downloaded_at
       FROM skill_downloads sd
       JOIN skills s ON s.id = sd.skill_id
       WHERE sd.user_id = $1 AND s.is_free = TRUE
       ORDER BY sd.skill_id, sd.downloaded_at DESC`,
      [userId]
    ),
    listReviewsByUser(userId),
    listFollowing(userId),
  ]);

  return {
    purchasedSkills: purchases,
    freeDownloads: downloadsResult.rows.map((r) => ({
      skillId: r.id,
      title: r.title,
      downloadedAt: r.downloaded_at,
    })),
    reviews,
    followingCreators: following.map((f) => ({
      id: f.id,
      username: f.username,
      displayName: f.display_name,
      avatarUrl: f.avatar_url,
    })),
  };
}
