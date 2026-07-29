import { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import { sendSuccess } from "../utils/response";
import { findUserByUsername } from "../services/user.service";
import { followUser, listFollowers, listFollowing, unfollowUser } from "../services/follow.service";

async function resolveTargetUserId(username: string): Promise<string> {
  const user = await findUserByUsername(username);
  if (!user) {
    throw new AppError("User not found", 404, "NOT_FOUND");
  }
  return user.id;
}

export async function follow(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const targetId = await resolveTargetUserId(req.params.username);
    await followUser(req.userId, targetId);
    sendSuccess(res, { following: true });
  } catch (err) {
    next(err);
  }
}

export async function unfollow(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const targetId = await resolveTargetUserId(req.params.username);
    await unfollowUser(req.userId, targetId);
    sendSuccess(res, { following: false });
  } catch (err) {
    next(err);
  }
}

export async function getFollowers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetId = await resolveTargetUserId(req.params.username);
    const followers = await listFollowers(targetId);
    sendSuccess(
      res,
      followers.map((f) => ({ id: f.id, username: f.username, displayName: f.display_name, avatarUrl: f.avatar_url }))
    );
  } catch (err) {
    next(err);
  }
}

export async function getFollowing(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const targetId = await resolveTargetUserId(req.params.username);
    const following = await listFollowing(targetId);
    sendSuccess(
      res,
      following.map((f) => ({ id: f.id, username: f.username, displayName: f.display_name, avatarUrl: f.avatar_url }))
    );
  } catch (err) {
    next(err);
  }
}
