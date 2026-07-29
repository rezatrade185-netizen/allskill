import { AppError } from "../middleware/error.middleware";

// PRD Section 9 — Pricing
export const MIN_PRICE_USD = 0.5;
export const MAX_PRICE_USD = 10000;

export type Currency = "USD" | "IRT";

/**
 * Validates a paid Skill's price against the USD limits, converting to IRT
 * using the administrator-configured static exchange rate when needed.
 * Free Skills (amount === 0) are not subject to these limits.
 */
export function validatePriceRange(
  amount: number,
  currency: Currency,
  usdToIrtRate: number
): void {
  if (currency === "USD") {
    if (amount < MIN_PRICE_USD || amount > MAX_PRICE_USD) {
      throw new AppError(
        `Price must be between $${MIN_PRICE_USD} and $${MAX_PRICE_USD}`,
        400,
        "PRICE_OUT_OF_RANGE"
      );
    }
    return;
  }

  const minIrt = MIN_PRICE_USD * usdToIrtRate;
  const maxIrt = MAX_PRICE_USD * usdToIrtRate;

  if (amount < minIrt || amount > maxIrt) {
    throw new AppError(
      `Price must be between ${minIrt.toLocaleString()} and ${maxIrt.toLocaleString()} IRT`,
      400,
      "PRICE_OUT_OF_RANGE"
    );
  }
}
