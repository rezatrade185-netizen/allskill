import { Router } from "express";
import { myPurchases, mySales, purchaseSkill } from "../controllers/purchase.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { purchaseLimiter } from "../middleware/rateLimit.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { createPurchaseSchema } from "../validators/commerce.validator";

const router = Router();

router.post("/", requireAuth, purchaseLimiter, validateBody(createPurchaseSchema), purchaseSkill);
router.get("/me", requireAuth, myPurchases);
router.get("/sales", requireAuth, mySales);

export default router;
