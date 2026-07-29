import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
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

  app.use(helmet());
  app.use(
    cors({
      origin: env.frontendUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan(env.isProduction ? "combined" : "dev"));

  app.get("/api/health", (_req, res) => {
    sendSuccess(res, { status: "ok", timestamp: new Date().toISOString() });
  });

  // Cover images are safe to serve publicly — only markdown source files are protected.
  app.use("/uploads/covers", express.static(COVERS_STORAGE_DIR));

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
