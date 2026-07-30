import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default("4000"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  FRONTEND_URL: z.string().default("http://localhost:5173"),

  // Trust proxy (see ARCHITECTURE note in app.ts) — number of reverse-proxy
  // hops to trust for client IP resolution (e.g. "1" for a single Nginx in
  // front of the app). "false" disables it (default, safe for local dev).
  TRUST_PROXY: z.string().default("false"),

  // Global API rate limit (express-rate-limit)
  RATE_LIMIT_GLOBAL_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_GLOBAL_MAX: z.coerce.number().int().positive().default(200),

  // Global slow-down (express-slow-down) — progressive delay layered under the global limiter
  SLOW_DOWN_GLOBAL_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  SLOW_DOWN_GLOBAL_DELAY_AFTER: z.coerce.number().int().positive().default(100),
  SLOW_DOWN_GLOBAL_DELAY_MS: z.coerce.number().int().nonnegative().default(250),

  // POST /api/auth/login
  RATE_LIMIT_LOGIN_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_LOGIN_MAX: z.coerce.number().int().positive().default(10),

  // POST /api/auth/register
  RATE_LIMIT_REGISTER_WINDOW_MS: z.coerce.number().int().positive().default(60 * 60 * 1000),
  RATE_LIMIT_REGISTER_MAX: z.coerce.number().int().positive().default(5),

  // POST /api/purchases
  RATE_LIMIT_PURCHASE_WINDOW_MS: z.coerce.number().int().positive().default(60 * 60 * 1000),
  RATE_LIMIT_PURCHASE_MAX: z.coerce.number().int().positive().default(20),

  // POST /api/withdrawals
  RATE_LIMIT_WITHDRAWAL_WINDOW_MS: z.coerce.number().int().positive().default(60 * 60 * 1000),
  RATE_LIMIT_WITHDRAWAL_MAX: z.coerce.number().int().positive().default(5),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  port: Number(parsed.data.PORT),
  nodeEnv: parsed.data.NODE_ENV,
  databaseUrl: parsed.data.DATABASE_URL,
  jwtSecret: parsed.data.JWT_SECRET,
  jwtExpiresIn: parsed.data.JWT_EXPIRES_IN,
  frontendUrl: parsed.data.FRONTEND_URL,
  isProduction: parsed.data.NODE_ENV === "production",

  // "false" | "true" | a number-like string (e.g. "1" for one proxy hop).
  // Parsed here rather than left as a raw string so app.ts can pass the
  // right type straight to app.set('trust proxy', ...).
  trustProxy: ((): boolean | number => {
    if (parsed.data.TRUST_PROXY === "false") return false;
    if (parsed.data.TRUST_PROXY === "true") return true;
    const n = Number(parsed.data.TRUST_PROXY);
    return Number.isFinite(n) ? n : false;
  })(),

  rateLimit: {
    global: {
      windowMs: parsed.data.RATE_LIMIT_GLOBAL_WINDOW_MS,
      max: parsed.data.RATE_LIMIT_GLOBAL_MAX,
    },
    slowDownGlobal: {
      windowMs: parsed.data.SLOW_DOWN_GLOBAL_WINDOW_MS,
      delayAfter: parsed.data.SLOW_DOWN_GLOBAL_DELAY_AFTER,
      delayMs: parsed.data.SLOW_DOWN_GLOBAL_DELAY_MS,
    },
    login: {
      windowMs: parsed.data.RATE_LIMIT_LOGIN_WINDOW_MS,
      max: parsed.data.RATE_LIMIT_LOGIN_MAX,
    },
    register: {
      windowMs: parsed.data.RATE_LIMIT_REGISTER_WINDOW_MS,
      max: parsed.data.RATE_LIMIT_REGISTER_MAX,
    },
    purchase: {
      windowMs: parsed.data.RATE_LIMIT_PURCHASE_WINDOW_MS,
      max: parsed.data.RATE_LIMIT_PURCHASE_MAX,
    },
    withdrawal: {
      windowMs: parsed.data.RATE_LIMIT_WITHDRAWAL_WINDOW_MS,
      max: parsed.data.RATE_LIMIT_WITHDRAWAL_MAX,
    },
  },
};
