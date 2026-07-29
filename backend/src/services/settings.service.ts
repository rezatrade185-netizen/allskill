import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";

const EXCHANGE_RATE_KEY = "usd_to_irt_rate";

export async function getSetting(key: string): Promise<string | null> {
  const result = await pool.query<{ value: string }>(
    "SELECT value FROM settings WHERE key = $1",
    [key]
  );
  return result.rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await pool.query(
    `INSERT INTO settings (key, value) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [key, value]
  );
}

/**
 * Returns the administrator-configured USD -> IRT exchange rate.
 * This is a static, admin-editable value — no live FX API is used,
 * per ARCHITECTURE.md / PROJECT_RULES.md ("avoid unnecessary complexity").
 */
export async function getUsdToIrtRate(): Promise<number> {
  const raw = await getSetting(EXCHANGE_RATE_KEY);
  if (!raw) {
    throw new AppError("Exchange rate is not configured", 500, "SETTING_MISSING");
  }
  const rate = Number(raw);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new AppError("Exchange rate is misconfigured", 500, "SETTING_INVALID");
  }
  return rate;
}

export async function setUsdToIrtRate(rate: number): Promise<void> {
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new AppError("Exchange rate must be a positive number", 400, "VALIDATION_ERROR");
  }
  await setSetting(EXCHANGE_RATE_KEY, String(rate));
}

const COMMISSION_KEY = "commission_percentage";

/**
 * Returns the administrator-configured marketplace commission percentage
 * (PRD Section 11). Static, admin-editable value — no dynamic pricing logic.
 */
export async function getCommissionPercentage(): Promise<number> {
  const raw = await getSetting(COMMISSION_KEY);
  if (!raw) {
    throw new AppError("Commission percentage is not configured", 500, "SETTING_MISSING");
  }
  const percentage = Number(raw);
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    throw new AppError("Commission percentage is misconfigured", 500, "SETTING_INVALID");
  }
  return percentage;
}

export async function setCommissionPercentage(percentage: number): Promise<void> {
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    throw new AppError(
      "Commission percentage must be between 0 and 100",
      400,
      "VALIDATION_ERROR"
    );
  }
  await setSetting(COMMISSION_KEY, String(percentage));
}
