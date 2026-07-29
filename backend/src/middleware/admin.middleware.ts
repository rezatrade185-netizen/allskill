import { NextFunction, Request, Response } from "express";
import { findUserById } from "../services/user.service";
import { sendError } from "../utils/response";

/**
 * Requires both authentication and administrator privileges. Must run
 * after requireAuth (or duplicate its check) since it depends on req.userId.
 * Consolidates the inline `is_admin` checks that were previously repeated
 * in settings/withdrawal controllers (Sprint 2/3) — no authorization
 * behavior changes, just removes duplication (Sprint 5 security review).
 */
export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.userId) {
    sendError(res, "Authentication required", 401, "UNAUTHORIZED");
    return;
  }

  const user = await findUserById(req.userId);
  if (!user?.is_admin) {
    sendError(res, "Administrator access required", 403, "FORBIDDEN");
    return;
  }

  next();
}
