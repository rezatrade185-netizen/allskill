import { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import { sendSuccess } from "../utils/response";
import {
  listAllWithdrawals,
  listWithdrawalsForUser,
  requestWithdrawal,
  updateWithdrawalStatus,
  WithdrawalStatus,
} from "../services/withdrawal.service";

export async function createWithdrawal(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const { amount, currency, destination } = req.body as {
      amount: number;
      currency: "USD" | "IRT";
      destination: string;
    };
    const withdrawal = await requestWithdrawal(req.userId, amount, currency, destination);
    sendSuccess(res, withdrawal, 201);
  } catch (err) {
    next(err);
  }
}

export async function myWithdrawals(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const withdrawals = await listWithdrawalsForUser(req.userId);
    sendSuccess(res, withdrawals);
  } catch (err) {
    next(err);
  }
}

// Admin-only status transition. Authorization is enforced by the
// requireAdmin middleware on the route (Sprint 5 consolidation — this
// previously duplicated an inline is_admin check; see admin.middleware.ts).
export async function adminUpdateWithdrawalStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status } = req.body as { status: WithdrawalStatus };
    const withdrawal = await updateWithdrawalStatus(req.params.id, status);
    sendSuccess(res, withdrawal);
  } catch (err) {
    next(err);
  }
}

// Admin-only listing across all users' withdrawal requests (Sprint 5 Admin Panel).
export async function adminListWithdrawals(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status = req.query.status as WithdrawalStatus | undefined;
    const withdrawals = await listAllWithdrawals(status);
    sendSuccess(res, withdrawals);
  } catch (err) {
    next(err);
  }
}
