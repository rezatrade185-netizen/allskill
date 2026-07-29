import { createApp } from "./app";
import { env } from "./config/env";
import { checkDatabaseConnection } from "./database/pool";
import { ensureStorageDirs } from "./utils/storage";

async function main(): Promise<void> {
  await checkDatabaseConnection();
  console.log("Database connection established.");

  await ensureStorageDirs();

  const app = createApp();

  app.listen(env.port, () => {
    console.log(`AllSkill API listening on port ${env.port} (${env.nodeEnv})`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
