import { Router } from "express";
import {
  closeRequest,
  createRequest,
  getRequest,
  listRequests,
} from "../controllers/skillRequest.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { validateBody, validateQuery } from "../middleware/validate.middleware";
import {
  createSkillRequestSchema,
  listSkillRequestsQuerySchema,
} from "../validators/skillRequest.validator";

const router = Router();

router.get("/", validateQuery(listSkillRequestsQuerySchema), listRequests);
router.post("/", requireAuth, validateBody(createSkillRequestSchema), createRequest);
router.get("/:id", getRequest);
router.patch("/:id/close", requireAuth, closeRequest);

export default router;
