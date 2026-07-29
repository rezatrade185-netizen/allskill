import { api } from "./api";
import { BuyerDashboard, CreatorDashboard } from "../types";

export function fetchCreatorDashboard(token: string): Promise<CreatorDashboard> {
  return api.get<CreatorDashboard>("/dashboard/creator", token);
}

export function fetchBuyerDashboard(token: string): Promise<BuyerDashboard> {
  return api.get<BuyerDashboard>("/dashboard/buyer", token);
}
