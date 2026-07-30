import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import { globalLimiter, globalSlowDown } from "./middleware/rateLimit.middleware";
import authRoutes from "./routes/auth.routes";
import adminRoutes from "./routes/admin.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import purchaseRoutes from "./routes/purchase.routes";
import settingsRoutes from "./routes/settings.routes";
import skillRequestRoutes from "./routes/skillRequest.routes";
import skillRoutes from "./routes/skill.routes";
import userRoutes from "./routes/user.routes";
import walletRoutes from "./routes/wallet.routes";
import withdrawalRoutes from "./routes/withdrawal.routes";
import { COVERS_STORAGE_DIR } from "./utils/storage";
import { sendSuccess } from "./utils/response";

export function createApp(): Express {
  const app = express();

  // Required for correct client-IP resolution (and therefore correct
  // rate limiting) behind a reverse proxy such as Nginx. Controlled by
  // TRUST_PROXY (see config/env.ts): "false" (default) for local/direct
  // deployments, or the number of trusted proxy hops in production
  // (typically "1" for a single Nginx in front of this app). Getting this
  // wrong either collapses all clients into one bucket (unset behind a
  // proxy) or makes the limiter spoofable via a forged X-Forwarded-For
  // header (set too permissively) — this must match the real topology.
  app.set("trust proxy", env.trustProxy);

  app.use(helmet());
  app.use(
    cors({
      origin: env.frontendUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan(env.isProduction ? "combined" : "dev"));

  // Registered before the global limiter so uptime/load-balancer health
  // checks are never rate-limited or slowed down.
  app.get("/api/health", (_req, res) => {
    sendSuccess(res, { status: "ok", timestamp: new Date().toISOString() });
  });

  // Cover images are safe to serve publicly — only markdown source files
  // are protected. Also registered before the limiter: static asset
  // serving shouldn't compete with API rate limits.
  app.use("/uploads/covers", express.static(COVERS_STORAGE_DIR));

  // Global rate limit + progressive slow-down apply to everything mounted
  // below this point. Dedicated, stricter limiters for specific endpoints
  // (login, register, purchases, withdrawals) are applied in their own
  // route files and run in addition to these, not instead of them.
  app.use(globalLimiter);
  app.use(globalSlowDown);

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/skills", skillRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/purchases", purchaseRoutes);
  app.use("/api/wallet", walletRoutes);
  app.use("/api/withdrawals", withdrawalRoutes);
  app.use("/api/skill-requests", skillRequestRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/admin", adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
