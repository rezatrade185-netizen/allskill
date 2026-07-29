import { api } from "./api";
import { AuthResponse, PublicUser } from "../types";

export interface RegisterPayload {
  email: string;
  username: string;
  password: string;
  displayName: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return api.post<AuthResponse>("/auth/register", payload);
}

export function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return api.post<AuthResponse>("/auth/login", payload);
}

export function fetchCurrentUser(token: string): Promise<PublicUser> {
  return api.get<PublicUser>("/users/me", token);
}

export function updateProfile(
  token: string,
  updates: Partial<Pick<PublicUser, "displayName" | "bio" | "avatarUrl">>
): Promise<PublicUser> {
  return api.patch<PublicUser>("/users/me", updates, token);
}
