import { Router } from "express";
import {
  adminListWithdrawals,
  adminUpdateWithdrawalStatus,
  createWithdrawal,
  myWithdrawals,
} from "../controllers/withdrawal.controller";
import { requireAdmin } from "../middleware/admin.middleware";
import { requireAuth } from "../middleware/auth.middleware";
import { withdrawalLimiter } from "../middleware/rateLimit.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { createWithdrawalSchema, updateWithdrawalStatusSchema } from "../validators/commerce.validator";

const router = Router();

router.post("/", requireAuth, withdrawalLimiter, validateBody(createWithdrawalSchema), createWithdrawal);
router.get("/me", requireAuth, myWithdrawals);
router.get("/", requireAuth, requireAdmin, adminListWithdrawals);
router.patch(
  "/:id",
  requireAuth,
  requireAdmin,
  validateBody(updateWithdrawalStatusSchema),
  adminUpdateWithdrawalStatus
);

export default router;
