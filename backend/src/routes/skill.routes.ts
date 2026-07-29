import { Router } from "express";
import {
  downloadSkill,
  editSkill,
  getCategories,
  getPlatforms,
  getSkill,
  getSkillForEdit,
  listSkills,
  trending,
  uploadSkill,
} from "../controllers/skill.controller";
import { getSkillReviews, submitReview } from "../controllers/review.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { uploadSkillFiles } from "../middleware/upload.middleware";
import { validateBody, validateQuery } from "../middleware/validate.middleware";
import { createSkillSchema, searchSkillsSchema, updateSkillSchema } from "../validators/skill.validator";
import { submitReviewSchema } from "../validators/review.validator";

const router = Router();

router.get("/platforms", getPlatforms);
router.get("/categories", getCategories);
router.get("/trending", trending);

router.get("/", validateQuery(searchSkillsSchema), listSkills);
router.post("/", requireAuth, uploadSkillFiles, validateBody(createSkillSchema), uploadSkill);
router.get("/:id", getSkill);
router.get("/:id/edit", requireAuth, getSkillForEdit);
router.patch("/:id", requireAuth, validateBody(updateSkillSchema), editSkill);
router.get("/:id/download", requireAuth, downloadSkill);

router.get("/:skillId/reviews", getSkillReviews);
router.post("/:skillId/reviews", requireAuth, validateBody(submitReviewSchema), submitReview);

export default router;
