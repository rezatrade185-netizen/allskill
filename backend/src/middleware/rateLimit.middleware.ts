import rateLimit, { Options as RateLimitOptions } from "express-rate-limit";
import slowDown, { Options as SlowDownOptions } from "express-slow-down";
import { Request, Response } from "express";
import { env } from "../config/env";
import { sendError } from "../utils/response";

/**
 * Rate limiting and progressive slow-down for the API (Production Hardening
 * phase). Every limiter here is a named, reusable middleware — same shape
 * as requireAuth/requireAdmin/validateBody — imported into whichever
 * route needs it, rather than configured inline per-route.
 *
 * All windows/thresholds are environment-configurable (see config/env.ts);
 * the values below are only the fallback defaults used when unset.
 *
 * IMPORTANT: correct client-IP resolution behind a reverse proxy (Nginx)
 * depends on `app.set('trust proxy', ...)` being configured correctly in
 * app.ts — see the note there. Without it, every limiter below will either
 * rate-limit all users as a single client, or be trivially spoofable via a
 * forged X-Forwarded-For header, depending on how trust proxy is (mis)set.
 */

// Uses the project's existing { success:false, message, code } envelope
// (utils/response.ts) instead of express-rate-limit's default plain-text
// response, so a 429 looks like every other API error to API consumers.
function rateLimitHandler(_req: Request, res: Response): void {
  sendError(res, "Too many requests. Please try again later.", 429, "RATE_LIMITED");
}

function makeLimiter(options: Partial<RateLimitOptions> & { windowMs: number; max: number }) {
  return rateLimit({
    standardHeaders: true, // adds RateLimit-* headers
    legacyHeaders: false, // omits deprecated X-RateLimit-* headers
    handler: rateLimitHandler,
    ...options,
  });
}

function makeSlowDown(options: Partial<SlowDownOptions> & { windowMs: number; delayAfter: number; delayMs: number }) {
  const { delayMs, ...rest } = options;
  return slowDown({
    delayMs: () => delayMs,
    ...rest,
  });
}

// --- Global (applied once, app-wide, in app.ts) ---

/**
 * Global API limiter. Catches everything not covered by a dedicated
 * limiter below, including 404s and unauthenticated traffic — applied
 * before route mounting so no endpoint is accidentally left unlimited.
 */
export const globalLimiter = makeLimiter({
  windowMs: env.rateLimit.global.windowMs,
  max: env.rateLimit.global.max,
});

/**
 * Global progressive slow-down, layered under the global limiter. Adds
 * latency as a client approaches the limit rather than only cutting off
 * at the hard ceiling — degrades gracefully instead of an abrupt wall.
 */
export const globalSlowDown = makeSlowDown({
  windowMs: env.rateLimit.slowDownGlobal.windowMs,
  delayAfter: env.rateLimit.slowDownGlobal.delayAfter,
  delayMs: env.rateLimit.slowDownGlobal.delayMs,
});

// --- Dedicated (applied per-route, in the relevant routes/*.routes.ts) ---

/**
 * POST /api/auth/login — classic credential-stuffing/brute-force target.
 * Tighter window+ceiling than the global limiter; deliberately does NOT
 * skip successful requests, so even a legitimate user repeatedly
 * re-authenticating counts toward the limit (simplest, safest default).
 */
export const loginLimiter = makeLimiter({
  windowMs: env.rateLimit.login.windowMs,
  max: env.rateLimit.login.max,
});

/**
 * POST /api/auth/register — bulk fake-account creation / enumeration.
 * Longer window, lower ceiling than login (legitimate re-registration
 * attempts are rare; repeated attempts are almost always automated).
 */
export const registerLimiter = makeLimiter({
  windowMs: env.rateLimit.register.windowMs,
  max: env.rateLimit.register.max,
});

/**
 * POST /api/purchases — triggers a real payment-provider charge and a
 * wallet-crediting DB transaction; meaningfully more expensive per-request
 * than an average read, and a future target for automated purchase-retry
 * abuse once real gateways are behind it.
 */
export const purchaseLimiter = makeLimiter({
  windowMs: env.rateLimit.purchase.windowMs,
  max: env.rateLimit.purchase.max,
});

/**
 * POST /api/withdrawals — moves money out; kept tight and separate from
 * the (much more frequent) GET /api/withdrawals/me reads, which stay
 * under the global limiter only.
 */
export const withdrawalLimiter = makeLimiter({
  windowMs: env.rateLimit.withdrawal.windowMs,
  max: env.rateLimit.withdrawal.max,
});
