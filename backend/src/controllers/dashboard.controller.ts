import { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import { sendSuccess } from "../utils/response";
import { getBuyerDashboard, getCreatorDashboard } from "../services/dashboard.service";

export async function creatorDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const dashboard = await getCreatorDashboard(req.userId);
    sendSuccess(res, dashboard);
  } catch (err) {
    next(err);
  }
}

export async function buyerDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const dashboard = await getBuyerDashboard(req.userId);
    sendSuccess(res, dashboard);
  } catch (err) {
    next(err);
  }
}
