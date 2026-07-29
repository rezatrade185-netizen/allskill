import { Router } from "express";
import { getMyWallet, getMyWalletTransactions } from "../controllers/wallet.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/me", requireAuth, getMyWallet);
router.get("/transactions", requireAuth, getMyWalletTransactions);

export default router;
