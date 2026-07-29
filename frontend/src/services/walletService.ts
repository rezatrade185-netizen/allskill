import { api } from "./api";
import { Wallet, WalletTransaction, Withdrawal } from "../types";

export function fetchWallet(token: string): Promise<Wallet> {
  return api.get<Wallet>("/wallet/me", token);
}

export function fetchWalletTransactions(
  token: string
): Promise<{ transactions: WalletTransaction[] }> {
  return api.get<{ transactions: WalletTransaction[] }>("/wallet/transactions", token);
}

export function requestWithdrawal(
  amount: number,
  currency: "USD" | "IRT",
  destination: string,
  token: string
): Promise<Withdrawal> {
  return api.post<Withdrawal>("/withdrawals", { amount, currency, destination }, token);
}

export function fetchMyWithdrawals(token: string): Promise<Withdrawal[]> {
  return api.get<Withdrawal[]>("/withdrawals/me", token);
}
