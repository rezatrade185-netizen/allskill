import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";
import { sendError } from "../utils/response";

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      sendError(res, firstIssue?.message ?? "Invalid request body", 400, "VALIDATION_ERROR");
      return;
    }
    req.body = result.data;
    next();
  };
}

export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      sendError(res, firstIssue?.message ?? "Invalid query parameters", 400, "VALIDATION_ERROR");
      return;
    }
    req.validatedQuery = result.data;
    next();
  };
}
