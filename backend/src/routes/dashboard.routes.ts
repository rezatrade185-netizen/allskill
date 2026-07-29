import { Router } from "express";
import { buyerDashboard, creatorDashboard } from "../controllers/dashboard.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/creator", requireAuth, creatorDashboard);
router.get("/buyer", requireAuth, buyerDashboard);

export default router;
