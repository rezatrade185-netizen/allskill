import { api } from "./api";
import {
  AdminDuplicateFlag,
  AdminSkill,
  AdminUser,
  AdminWithdrawal,
  CatalogEntry,
  MarketplaceStats,
  Pagination,
} from "../types";

export function fetchStats(token: string): Promise<MarketplaceStats> {
  return api.get<MarketplaceStats>("/admin/stats", token);
}

export function fetchAdminUsers(
  token: string,
  page = 1,
  search?: string
): Promise<{ users: AdminUser[]; pagination: Pagination }> {
  const params = new URLSearchParams({ page: String(page) });
  if (search) params.set("search", search);
  return api.get(`/admin/users?${params.toString()}`, token);
}

export function deactivateUser(id: string, token: string): Promise<{ deactivated: boolean }> {
  return api.patch(`/admin/users/${id}/deactivate`, undefined, token);
}

export function reactivateUser(id: string, token: string): Promise<{ deactivated: boolean }> {
  return api.patch(`/admin/users/${id}/reactivate`, undefined, token);
}

export function fetchAdminSkills(
  token: string,
  page = 1,
  search?: string
): Promise<{ skills: AdminSkill[]; pagination: Pagination }> {
  const params = new URLSearchParams({ page: String(page) });
  if (search) params.set("search", search);
  return api.get(`/admin/skills?${params.toString()}`, token);
}

export function adminUnpublishSkill(id: string, token: string): Promise<{ status: string }> {
  return api.patch(`/admin/skills/${id}/unpublish`, undefined, token);
}

export function adminRepublishSkill(id: string, token: string): Promise<{ status: string }> {
  return api.patch(`/admin/skills/${id}/republish`, undefined, token);
}

export function adminDeleteSkill(id: string, token: string): Promise<{ deleted: boolean }> {
  return api.delete(`/admin/skills/${id}`, token);
}

export function fetchDuplicateFlags(
  token: string,
  status = "pending_review"
): Promise<AdminDuplicateFlag[]> {
  return api.get(`/admin/duplicate-flags?status=${status}`, token);
}

export function resolveDuplicateFlag(
  id: string,
  status: "reviewed_ok" | "reviewed_duplicate",
  token: string
): Promise<{ status: string }> {
  return api.patch(`/admin/duplicate-flags/${id}`, { status }, token);
}

export function fetchAdminWithdrawals(
  token: string,
  status?: string
): Promise<AdminWithdrawal[]> {
  const query = status ? `?status=${status}` : "";
  return api.get(`/withdrawals${query}`, token);
}

export function adminUpdateWithdrawal(
  id: string,
  status: "approved" | "rejected" | "paid",
  token: string
): Promise<AdminWithdrawal> {
  return api.patch(`/withdrawals/${id}`, { status }, token);
}

export function fetchAdminCategories(token: string): Promise<CatalogEntry[]> {
  return api.get("/admin/categories", token);
}

export function createAdminCategory(name: string, token: string): Promise<CatalogEntry> {
  return api.post("/admin/categories", { name }, token);
}

export function setAdminCategoryActive(
  id: string,
  isActive: boolean,
  token: string
): Promise<{ isActive: boolean }> {
  return api.patch(`/admin/categories/${id}`, { isActive }, token);
}

export function fetchAdminPlatforms(token: string): Promise<CatalogEntry[]> {
  return api.get("/admin/platforms", token);
}

export function createAdminPlatform(name: string, token: string): Promise<CatalogEntry> {
  return api.post("/admin/platforms", { name }, token);
}

export function setAdminPlatformActive(
  id: string,
  isActive: boolean,
  token: string
): Promise<{ isActive: boolean }> {
  return api.patch(`/admin/platforms/${id}`, { isActive }, token);
}

export function adminDeleteReview(id: string, token: string): Promise<{ deleted: boolean }> {
  return api.delete(`/admin/reviews/${id}`, token);
}
