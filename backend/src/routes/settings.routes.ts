import { Router } from "express";
import {
  getCommissionRate,
  getExchangeRate,
  updateCommissionRate,
  updateExchangeRate,
} from "../controllers/settings.controller";
import { requireAdmin } from "../middleware/admin.middleware";
import { requireAuth } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { updateCommissionSchema } from "../validators/commerce.validator";
import { updateExchangeRateSchema } from "../validators/skill.validator";

const router = Router();

router.get("/exchange-rate", getExchangeRate);
router.patch(
  "/exchange-rate",
  requireAuth,
  requireAdmin,
  validateBody(updateExchangeRateSchema),
  updateExchangeRate
);

router.get("/commission-rate", getCommissionRate);
router.patch(
  "/commission-rate",
  requireAuth,
  requireAdmin,
  validateBody(updateCommissionSchema),
  updateCommissionRate
);

export default router;
