import { api } from "./api";
import { Purchase } from "../types";

export function purchaseSkill(
  skillId: string,
  paymentProvider: "crypto" | "iranian_gateway",
  token: string
): Promise<Purchase> {
  return api.post<Purchase>("/purchases", { skillId, paymentProvider }, token);
}

export function fetchMyPurchases(token: string): Promise<Purchase[]> {
  return api.get<Purchase[]>("/purchases/me", token);
}

export function fetchMySales(token: string): Promise<Purchase[]> {
  return api.get<Purchase[]>("/purchases/sales", token);
}
