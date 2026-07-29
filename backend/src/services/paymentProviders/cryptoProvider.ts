import crypto from "crypto";
import { ChargeInput, ChargeResult, PaymentProvider } from "./paymentProvider.interface";

/**
 * Mock Cryptocurrency provider (PRD Section 10 — available to all users,
 * International and Iranian alike). Settles in USD. A real implementation
 * would integrate a crypto payment gateway; this always succeeds
 * synchronously, which is acceptable for MVP per PROJECT_RULES.md.
 */
export class CryptoPaymentProvider implements PaymentProvider {
  readonly name = "crypto" as const;
  readonly supportedCurrency = "USD" as const;

  async charge(_input: ChargeInput): Promise<ChargeResult> {
    return {
      success: true,
      providerReference: `crypto_${crypto.randomUUID()}`,
    };
  }
}
