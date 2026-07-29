import { api } from "./api";
import { FollowedUser } from "../types";

export function followCreator(username: string, token: string): Promise<{ following: boolean }> {
  return api.post<{ following: boolean }>(`/users/${username}/follow`, undefined, token);
}

export function unfollowCreator(username: string, token: string): Promise<{ following: boolean }> {
  return api.delete<{ following: boolean }>(`/users/${username}/follow`, token);
}

export function fetchFollowers(username: string): Promise<FollowedUser[]> {
  return api.get<FollowedUser[]>(`/users/${username}/followers`);
}

export function fetchFollowing(username: string): Promise<FollowedUser[]> {
  return api.get<FollowedUser[]>(`/users/${username}/following`);
}
