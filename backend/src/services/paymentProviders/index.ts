import { AppError } from "../../middleware/error.middleware";
import { CryptoPaymentProvider } from "./cryptoProvider";
import { IranianGatewayPaymentProvider } from "./iranianGatewayProvider";
import { PaymentProvider, PaymentProviderName } from "./paymentProvider.interface";

const providers: Record<PaymentProviderName, PaymentProvider> = {
  crypto: new CryptoPaymentProvider(),
  iranian_gateway: new IranianGatewayPaymentProvider(),
};

export function getPaymentProvider(name: PaymentProviderName): PaymentProvider {
  const provider = providers[name];
  if (!provider) {
    throw new AppError("Unsupported payment provider", 400, "INVALID_PAYMENT_PROVIDER");
  }
  return provider;
}
