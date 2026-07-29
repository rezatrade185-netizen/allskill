import { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import { sendSuccess } from "../utils/response";
import { createPurchase, listPurchasesAsBuyer, listSalesAsSeller } from "../services/purchase.service";

export async function purchaseSkill(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const { skillId, paymentProvider } = req.body as {
      skillId: string;
      paymentProvider: "crypto" | "iranian_gateway";
    };
    const purchase = await createPurchase(req.userId, skillId, paymentProvider);
    sendSuccess(res, purchase, 201);
  } catch (err) {
    next(err);
  }
}

export async function myPurchases(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const purchases = await listPurchasesAsBuyer(req.userId);
    sendSuccess(res, purchases);
  } catch (err) {
    next(err);
  }
}

export async function mySales(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const sales = await listSalesAsSeller(req.userId);
    sendSuccess(res, sales);
  } catch (err) {
    next(err);
  }
}
