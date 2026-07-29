import { z } from "zod";

export const createPurchaseSchema = z.object({
  skillId: z.string().uuid("Invalid Skill id"),
  paymentProvider: z.enum(["crypto", "iranian_gateway"]),
});

export const createWithdrawalSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  currency: z.enum(["USD", "IRT"]),
  destination: z
    .string()
    .trim()
    .min(5, "Wallet address or bank information is required")
    .max(500),
});

export const updateWithdrawalStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "paid"]),
});

export const updateCommissionSchema = z.object({
  percentage: z.coerce.number().min(0).max(100),
});
