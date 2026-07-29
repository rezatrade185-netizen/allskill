import { z } from "zod";

export const createSkillRequestSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150),
  description: z.string().trim().min(1, "Description is required"),
  categoryId: z.string().uuid("Invalid category"),
  platformId: z.string().uuid("Invalid platform"),
  suggestedBudgetAmount: z.coerce.number().min(0).optional(),
  suggestedBudgetCurrency: z.enum(["USD", "IRT"]).optional(),
});

export const listSkillRequestsQuerySchema = z.object({
  status: z.enum(["open", "fulfilled", "closed"]).optional(),
  platform: z.string().trim().optional(),
  category: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
