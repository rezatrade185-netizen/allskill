import { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/jwt";
import { sendError } from "../utils/response";

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    sendError(res, "Authentication required", 401, "UNAUTHORIZED");
    return;
  }

  const token = authHeader.slice("Bearer ".length);

  try {
    const payload = verifyToken(token);
    req.userId = payload.userId;
    next();
  } catch {
    sendError(res, "Invalid or expired token", 401, "UNAUTHORIZED");
  }
}

/**
 * For public endpoints that personalize their response when a caller is
 * authenticated (e.g. "does the viewer already follow this creator") but
 * must still work for anonymous visitors. Never rejects the request —
 * an absent or invalid token simply leaves req.userId unset.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const payload = verifyToken(authHeader.slice("Bearer ".length));
      req.userId = payload.userId;
    } catch {
      // Invalid/expired token on an optional-auth route — proceed as anonymous.
    }
  }
  next();
}
