import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";

export async function followUser(followerId: string, followedId: string): Promise<void> {
  if (followerId === followedId) {
    throw new AppError("You cannot follow yourself", 400, "CANNOT_FOLLOW_SELF");
  }
  await pool.query(
    `INSERT INTO follows (follower_id, followed_id) VALUES ($1, $2)
     ON CONFLICT (follower_id, followed_id) DO NOTHING`,
    [followerId, followedId]
  );
}

export async function unfollowUser(followerId: string, followedId: string): Promise<void> {
  await pool.query("DELETE FROM follows WHERE follower_id = $1 AND followed_id = $2", [
    followerId,
    followedId,
  ]);
}

export async function isFollowing(followerId: string, followedId: string): Promise<boolean> {
  const result = await pool.query(
    "SELECT 1 FROM follows WHERE follower_id = $1 AND followed_id = $2",
    [followerId, followedId]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function countFollowers(userId: string): Promise<number> {
  const result = await pool.query<{ count: string }>(
    "SELECT COUNT(*) FROM follows WHERE followed_id = $1",
    [userId]
  );
  return Number(result.rows[0].count);
}

export async function countFollowing(userId: string): Promise<number> {
  const result = await pool.query<{ count: string }>(
    "SELECT COUNT(*) FROM follows WHERE follower_id = $1",
    [userId]
  );
  return Number(result.rows[0].count);
}

interface FollowedUserRow {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
}

export async function listFollowing(userId: string): Promise<FollowedUserRow[]> {
  const result = await pool.query<FollowedUserRow>(
    `SELECT u.id, u.username, u.display_name, u.avatar_url
     FROM follows f JOIN users u ON u.id = f.followed_id
     WHERE f.follower_id = $1
     ORDER BY f.created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function listFollowers(userId: string): Promise<FollowedUserRow[]> {
  const result = await pool.query<FollowedUserRow>(
    `SELECT u.id, u.username, u.display_name, u.avatar_url
     FROM follows f JOIN users u ON u.id = f.follower_id
     WHERE f.followed_id = $1
     ORDER BY f.created_at DESC`,
    [userId]
  );
  return result.rows;
}
