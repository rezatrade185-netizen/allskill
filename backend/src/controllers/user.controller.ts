import { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import { toPublicUser } from "../types/user";
import { sendSuccess } from "../utils/response";
import {
  findUserById,
  findUserByUsername,
  getCreatorProfileStats,
  updateUserProfile,
} from "../services/user.service";
import { isFollowing } from "../services/follow.service";

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const user = await findUserById(req.userId);
    if (!user) {
      throw new AppError("User not found", 404, "NOT_FOUND");
    }
    sendSuccess(res, toPublicUser(user));
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const user = await updateUserProfile(req.userId, req.body);
    sendSuccess(res, toPublicUser(user));
  } catch (err) {
    next(err);
  }
}

export async function getUserByUsername(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await findUserByUsername(req.params.username);
    if (!user) {
      throw new AppError("User not found", 404, "NOT_FOUND");
    }

    const stats = await getCreatorProfileStats(user.id);
    const viewerIsFollowing = req.userId ? await isFollowing(req.userId, user.id) : false;

    sendSuccess(res, {
      ...toPublicUser(user),
      ...stats,
      isFollowedByViewer: viewerIsFollowing,
    });
  } catch (err) {
    next(err);
  }
}
