import { api } from "./api";
import { CreatorProfile } from "../types";

export function fetchPublicProfile(username: string, token?: string | null): Promise<CreatorProfile> {
  return api.get<CreatorProfile>(`/users/${username}`, token);
}
