import { z } from "zod";

export const LICENSES = ["Personal", "Commercial", "Team"] as const;
export const UPDATE_POLICIES = [
  "Free Updates Forever",
  "Free Updates Until Skill Price Reaches $10",
  "Paid Upgrades",
  "Major Versions Only",
] as const;

// multipart/form-data sends booleans as the strings "true"/"false".
// z.coerce.boolean() is unsafe here because Boolean("false") === true;
// this explicitly maps the two accepted string values instead.
const booleanFromForm = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((val) => val === true || val === "true");

// multipart/form-data fields arrive as strings, so numbers/booleans are coerced.
export const createSkillSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(150),
    description: z.string().trim().min(1, "Description is required"),
    platformId: z.string().uuid("Invalid platform"),
    categoryId: z.string().uuid("Invalid category"),
    license: z.enum(LICENSES),
    isFree: booleanFromForm.default(false),
    priceAmount: z.coerce.number().min(0).default(0),
    priceCurrency: z.enum(["USD", "IRT"]).default("USD"),
    currentVersion: z.string().trim().min(1).max(30).default("1.0.0"),
    releaseNotes: z.string().trim().min(1).max(2000).default("Initial release."),
    updatePolicy: z.enum(UPDATE_POLICIES).default("Free Updates Forever"),
    fulfillsRequestId: z.string().uuid().optional(),
  })
  .refine((data) => data.isFree || data.priceAmount > 0, {
    message: "Paid Skills must have a price greater than 0",
    path: ["priceAmount"],
  });

export type CreateSkillInput = z.infer<typeof createSkillSchema>;

export const searchSkillsSchema = z.object({
  q: z.string().trim().optional(),
  platform: z.string().trim().optional(),
  category: z.string().trim().optional(),
  creator: z.string().trim().optional(),
  pricing: z.enum(["free", "paid"]).optional(),
  currency: z.enum(["USD", "IRT"]).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type SearchSkillsInput = z.infer<typeof searchSkillsSchema>;

export const updateSkillSchema = z.object({
  title: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().min(1).optional(),
  license: z.enum(LICENSES).optional(),
  isFree: z.coerce.boolean().optional(),
  priceAmount: z.coerce.number().min(0).optional(),
  priceCurrency: z.enum(["USD", "IRT"]).optional(),
  currentVersion: z.string().trim().min(1).max(30).optional(),
  releaseNotes: z.string().trim().min(1).max(2000).optional(),
  updatePolicy: z.enum(UPDATE_POLICIES).optional(),
  status: z.enum(["published", "unpublished"]).optional(),
});

export const updateExchangeRateSchema = z.object({
  rate: z.coerce.number().positive("Exchange rate must be a positive number"),
});
