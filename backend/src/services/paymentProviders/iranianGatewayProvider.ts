import crypto from "crypto";
import { ChargeInput, ChargeResult, PaymentProvider } from "./paymentProvider.interface";

/**
 * Mock Iranian Bank Gateway provider (PRD Section 10 — Iranian users only).
 * Settles in IRT. A real implementation would integrate an Iranian payment
 * gateway; this always succeeds synchronously, which is acceptable for MVP
 * per PROJECT_RULES.md.
 */
export class IranianGatewayPaymentProvider implements PaymentProvider {
  readonly name = "iranian_gateway" as const;
  readonly supportedCurrency = "IRT" as const;

  async charge(_input: ChargeInput): Promise<ChargeResult> {
    return {
      success: true,
      providerReference: `irgw_${crypto.randomUUID()}`,
    };
  }
}
