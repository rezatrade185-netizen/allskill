import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../utils/response";
import {
  getCommissionPercentage,
  getUsdToIrtRate,
  setCommissionPercentage,
  setUsdToIrtRate,
} from "../services/settings.service";

export async function getExchangeRate(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rate = await getUsdToIrtRate();
    sendSuccess(res, { usdToIrtRate: rate });
  } catch (err) {
    next(err);
  }
}

// Authorization is enforced by the requireAdmin middleware on the route.
export async function updateExchangeRate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { rate } = req.body as { rate: number };
    await setUsdToIrtRate(rate);
    sendSuccess(res, { usdToIrtRate: rate });
  } catch (err) {
    next(err);
  }
}

export async function getCommissionRate(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const percentage = await getCommissionPercentage();
    sendSuccess(res, { commissionPercentage: percentage });
  } catch (err) {
    next(err);
  }
}

// Authorization is enforced by the requireAdmin middleware on the route.
export async function updateCommissionRate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { percentage } = req.body as { percentage: number };
    await setCommissionPercentage(percentage);
    sendSuccess(res, { commissionPercentage: percentage });
  } catch (err) {
    next(err);
  }
}
