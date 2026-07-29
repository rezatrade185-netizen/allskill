import { NextFunction, Request, Response } from "express";
import { MulterError } from "multer";
import { env } from "../config/env";
import { sendError } from "../utils/response";

export class AppError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 400, code = "BAD_REQUEST") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404, "NOT_FOUND");
}

// Express requires a 4-arg signature to recognize this as an error handler,
// even though req/next are unused here.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode, err.code);
    return;
  }

  if (err instanceof MulterError) {
    sendError(res, err.message, 400, "UPLOAD_ERROR");
    return;
  }

  // multer's fileFilter rejects by calling cb(new Error(...)), which arrives
  // here as a plain Error rather than a MulterError.
  if (
    err instanceof Error &&
    (err.message.includes("Only .md") || err.message.includes("Cover image must be"))
  ) {
    sendError(res, err.message, 400, "UPLOAD_ERROR");
    return;
  }

  // Never leak internal details (stack traces, SQL, env vars) to the client
  console.error("Unhandled error:", err);
  sendError(res, "An unexpected error occurred", 500, "INTERNAL_ERROR");
  if (!env.isProduction && err instanceof Error) {
    console.error(err.stack);
  }
}
