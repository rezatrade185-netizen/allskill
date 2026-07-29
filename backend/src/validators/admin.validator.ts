import { z } from "zod";

export const createCatalogEntrySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50),
});

export const setActiveSchema = z.object({
  isActive: z.coerce.boolean(),
});

export const resolveDuplicateFlagSchema = z.object({
  status: z.enum(["reviewed_ok", "reviewed_duplicate"]),
});
