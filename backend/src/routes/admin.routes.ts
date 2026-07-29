import { Router } from "express";
import * as admin from "../controllers/admin.controller";
import { requireAdmin } from "../middleware/admin.middleware";
import { requireAuth } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import {
  createCatalogEntrySchema,
  resolveDuplicateFlagSchema,
  setActiveSchema,
} from "../validators/admin.validator";

const router = Router();

// Every route in this file requires both authentication and admin privileges.
router.use(requireAuth, requireAdmin);

router.get("/stats", admin.getStats);

router.get("/users", admin.listUsers);
router.patch("/users/:id/deactivate", admin.deactivateUser);
router.patch("/users/:id/reactivate", admin.reactivateUser);

router.get("/skills", admin.listSkills);
router.patch("/skills/:id/unpublish", admin.unpublishSkill);
router.patch("/skills/:id/republish", admin.republishSkill);
router.delete("/skills/:id", admin.deleteSkill);

router.get("/duplicate-flags", admin.listDuplicateFlags);
router.patch(
  "/duplicate-flags/:id",
  validateBody(resolveDuplicateFlagSchema),
  admin.resolveDuplicateFlag
);

router.get("/categories", admin.listCategories);
router.post("/categories", validateBody(createCatalogEntrySchema), admin.createCategory);
router.patch("/categories/:id", validateBody(setActiveSchema), admin.setCategoryActive);

router.get("/platforms", admin.listPlatforms);
router.post("/platforms", validateBody(createCatalogEntrySchema), admin.createPlatform);
router.patch("/platforms/:id", validateBody(setActiveSchema), admin.setPlatformActive);

router.delete("/reviews/:id", admin.deleteReview);

export default router;
