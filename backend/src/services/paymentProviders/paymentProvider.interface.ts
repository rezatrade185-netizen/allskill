export type PaymentProviderName = "crypto" | "iranian_gateway";

export interface ChargeInput {
  buyerId: string;
  amount: number;
  currency: "USD" | "IRT";
}

export interface ChargeResult {
  success: boolean;
  providerReference: string;
  failureReason?: string;
}

/**
 * Payment providers are interchangeable behind this interface (PRD Section
 * 10: "Payment providers should be replaceable without changing business
 * logic"). Mock implementations are acceptable during MVP development.
 */
export interface PaymentProvider {
  readonly name: PaymentProviderName;
  /** The currency this provider settles in (PRD Section 10 region mapping). */
  readonly supportedCurrency: "USD" | "IRT";
  charge(input: ChargeInput): Promise<ChargeResult>;
}
