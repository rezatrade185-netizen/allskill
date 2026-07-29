import { api } from "./api";
import { Pagination, SkillRequest } from "../types";

export interface CreateSkillRequestPayload {
  title: string;
  description: string;
  categoryId: string;
  platformId: string;
  suggestedBudgetAmount?: number;
  suggestedBudgetCurrency?: "USD" | "IRT";
}

export function createSkillRequest(
  payload: CreateSkillRequestPayload,
  token: string
): Promise<SkillRequest> {
  return api.post<SkillRequest>("/skill-requests", payload, token);
}

export interface SkillRequestFilters {
  status?: "open" | "fulfilled" | "closed";
  platform?: string;
  category?: string;
  page?: number;
  pageSize?: number;
}

export function fetchSkillRequests(
  filters: SkillRequestFilters
): Promise<{ requests: SkillRequest[]; pagination: Pagination }> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return api.get(`/skill-requests${query ? `?${query}` : ""}`);
}

export function fetchSkillRequest(id: string): Promise<SkillRequest> {
  return api.get<SkillRequest>(`/skill-requests/${id}`);
}

export function closeSkillRequest(id: string, token: string): Promise<SkillRequest> {
  return api.patch<SkillRequest>(`/skill-requests/${id}/close`, undefined, token);
}
