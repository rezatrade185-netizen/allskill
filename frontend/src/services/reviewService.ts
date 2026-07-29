import { api } from "./api";
import { Review } from "../types";

export function fetchSkillReviews(skillId: string): Promise<Review[]> {
  return api.get<Review[]>(`/skills/${skillId}/reviews`);
}

export function submitReview(
  skillId: string,
  rating: number,
  comment: string | undefined,
  token: string
): Promise<Review> {
  return api.post<Review>(`/skills/${skillId}/reviews`, { rating, comment }, token);
}
