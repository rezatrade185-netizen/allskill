import { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import { sendSuccess } from "../utils/response";
import { createOrUpdateReview, listReviewsForSkill } from "../services/review.service";

export async function submitReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const { rating, comment } = req.body as { rating: number; comment?: string };
    const review = await createOrUpdateReview(req.userId, req.params.skillId, rating, comment);
    sendSuccess(res, review, 201);
  } catch (err) {
    next(err);
  }
}

export async function getSkillReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const reviews = await listReviewsForSkill(req.params.skillId);
    sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
}
