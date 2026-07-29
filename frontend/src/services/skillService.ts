import { api, API_BASE_URL } from "./api";
import { Lookup, Skill, SkillSearchResult, UploadSkillResult } from "../types";

export function fetchPlatforms(): Promise<Lookup[]> {
  return api.get<Lookup[]>("/skills/platforms");
}

export function fetchCategories(): Promise<Lookup[]> {
  return api.get<Lookup[]>("/skills/categories");
}

export interface SearchFilters {
  q?: string;
  platform?: string;
  category?: string;
  creator?: string;
  pricing?: "free" | "paid";
  page?: number;
  pageSize?: number;
}

export function searchSkills(filters: SearchFilters): Promise<SkillSearchResult> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return api.get<SkillSearchResult>(`/skills${query ? `?${query}` : ""}`);
}

export function fetchSkill(id: string): Promise<Skill> {
  return api.get<Skill>(`/skills/${id}`);
}

/**
 * Owner-scoped lookup (added in the "Owner Lookup Fix" hardening pass):
 * returns the Skill regardless of publish status, but only to its own
 * creator. Used by the Edit page so it can be reloaded even after the
 * Skill has been unpublished.
 */
export function fetchSkillForEdit(id: string, token: string): Promise<Skill> {
  return api.get<Skill>(`/skills/${id}/edit`, token);
}

export interface UploadSkillPayload {
  title: string;
  description: string;
  platformId: string;
  categoryId: string;
  license: string;
  isFree: boolean;
  priceAmount?: number;
  priceCurrency?: "USD" | "IRT";
  markdownFile: File;
  coverImage?: File;
  fulfillsRequestId?: string;
}

export function uploadSkill(
  payload: UploadSkillPayload,
  token: string
): Promise<UploadSkillResult> {
  const formData = new FormData();
  formData.set("title", payload.title);
  formData.set("description", payload.description);
  formData.set("platformId", payload.platformId);
  formData.set("categoryId", payload.categoryId);
  formData.set("license", payload.license);
  formData.set("isFree", String(payload.isFree));
  if (!payload.isFree) {
    formData.set("priceAmount", String(payload.priceAmount ?? 0));
    formData.set("priceCurrency", payload.priceCurrency ?? "USD");
  }
  if (payload.fulfillsRequestId) {
    formData.set("fulfillsRequestId", payload.fulfillsRequestId);
  }
  formData.set("skillFile", payload.markdownFile);
  if (payload.coverImage) {
    formData.set("coverImage", payload.coverImage);
  }

  return api.postForm<UploadSkillResult>("/skills", formData, token);
}

export interface UpdateSkillPayload {
  title?: string;
  description?: string;
  license?: string;
  isFree?: boolean;
  priceAmount?: number;
  priceCurrency?: "USD" | "IRT";
  currentVersion?: string;
  releaseNotes?: string;
  updatePolicy?: string;
  status?: "published" | "unpublished";
}

export function updateSkill(
  skillId: string,
  payload: UpdateSkillPayload,
  token: string
): Promise<Skill> {
  return api.patch<Skill>(`/skills/${skillId}`, payload, token);
}

export function fetchTrendingSkills(limit = 10): Promise<Skill[]> {
  return api.get<Skill[]>(`/skills/trending?limit=${limit}`);
}

export function downloadUrl(skillId: string): string {
  return `${API_BASE_URL}/skills/${skillId}/download`;
}

/**
 * Downloads now require an Authorization header (secure download,
 * PRD Section 16), so a plain <a href> won't carry the token. This fetches
 * the file with auth and triggers a browser save via an object URL.
 */
export async function triggerSkillDownload(
  skillId: string,
  token: string,
  fileName: string
): Promise<void> {
  const response = await fetch(downloadUrl(skillId), {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message ?? "Download failed");
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
