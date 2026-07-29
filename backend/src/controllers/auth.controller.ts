import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../utils/response";
import { loginUser, registerUser } from "../services/auth.service";

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await registerUser(req.body);
    sendSuccess(res, result, 201);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await loginUser(req.body);
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}
