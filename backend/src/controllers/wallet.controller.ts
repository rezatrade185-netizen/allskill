import { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import { sendSuccess } from "../utils/response";
import { getOrCreateWallet, listWalletTransactions, toPublicWallet } from "../services/wallet.service";

export async function getMyWallet(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const wallet = await getOrCreateWallet(req.userId);
    sendSuccess(res, toPublicWallet(wallet));
  } catch (err) {
    next(err);
  }
}

export async function getMyWalletTransactions(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const page = Number(req.query.page ?? 1) || 1;
    const pageSize = Math.min(Number(req.query.pageSize ?? 20) || 20, 50);

    const { transactions, total } = await listWalletTransactions(req.userId, page, pageSize);
    sendSuccess(res, {
      transactions: transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amount: Number(t.amount),
        currency: t.currency,
        balanceType: t.balance_type,
        description: t.description,
        createdAt: t.created_at,
      })),
      pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) || 1 },
    });
  } catch (err) {
    next(err);
  }
}
