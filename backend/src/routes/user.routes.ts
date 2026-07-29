import { Router } from "express";
import { follow, getFollowers, getFollowing, unfollow } from "../controllers/follow.controller";
import { getMe, getUserByUsername, updateMe } from "../controllers/user.controller";
import { optionalAuth, requireAuth } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { updateProfileSchema } from "../validators/auth.validator";

const router = Router();

router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, validateBody(updateProfileSchema), updateMe);

router.post("/:username/follow", requireAuth, follow);
router.delete("/:username/follow", requireAuth, unfollow);
router.get("/:username/followers", getFollowers);
router.get("/:username/following", getFollowing);

router.get("/:username", optionalAuth, getUserByUsername);

export default router;
