import { NextFunction, Request, Response } from "express";
import path from "path";
import { AppError } from "../middleware/error.middleware";
import { toPublicSkill } from "../types/skill";
import { sendSuccess } from "../utils/response";
import {
  createSkill,
  findSkillById,
  findSkillByIdAnyStatus,
  incrementDownloadCount,
  logSkillDownload,
  searchSkills,
  updateSkill,
} from "../services/skill.service";
import { hasCompletedPurchase } from "../services/purchase.service";
import { getTrendingSkills } from "../services/trending.service";
import { CreateSkillInput, SearchSkillsInput } from "../validators/skill.validator";
import { listCategories, listPlatforms } from "../services/lookup.service";

interface MulterFiles {
  skillFile?: Express.Multer.File[];
  coverImage?: Express.Multer.File[];
}

export async function uploadSkill(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }

    const files = req.files as MulterFiles | undefined;
    const markdownFile = files?.skillFile?.[0];
    if (!markdownFile) {
      throw new AppError("A markdown (.md) Skill file is required", 400, "FILE_REQUIRED");
    }

    const coverImage = files?.coverImage?.[0];

    const { skill, warnings } = await createSkill(req.userId, req.body as CreateSkillInput, {
      markdownBuffer: markdownFile.buffer,
      markdownFileName: markdownFile.originalname,
      coverImageBuffer: coverImage?.buffer,
      coverImageOriginalName: coverImage?.originalname,
    });

    sendSuccess(res, { skill: toPublicSkill(skill), warnings }, 201);
  } catch (err) {
    next(err);
  }
}

export async function getSkill(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const skill = await findSkillById(req.params.id);
    if (!skill) {
      throw new AppError("Skill not found", 404, "NOT_FOUND");
    }
    sendSuccess(res, toPublicSkill(skill));
  } catch (err) {
    next(err);
  }
}

/**
 * Owner-scoped lookup used to reload the Edit page. Unlike getSkill, this
 * ignores publish status — but only for the Skill's own creator. Any other
 * caller (including other authenticated users) gets the same 404 as a
 * truly nonexistent Skill, so this never reveals whether an unpublished
 * Skill exists to anyone but its owner.
 */
export async function getSkillForEdit(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const skill = await findSkillByIdAnyStatus(req.params.id);
    if (!skill || skill.creator_id !== req.userId) {
      throw new AppError("Skill not found", 404, "NOT_FOUND");
    }
    sendSuccess(res, toPublicSkill(skill));
  } catch (err) {
    next(err);
  }
}

export async function listSkills(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filters = req.validatedQuery as SearchSkillsInput;
    const result = await searchSkills(filters);
    sendSuccess(res, {
      skills: result.skills.map(toPublicSkill),
      pagination: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: Math.ceil(result.total / result.pageSize) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadSkill(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }

    const skill = await findSkillByIdAnyStatus(req.params.id);
    if (!skill) {
      throw new AppError("Skill not found", 404, "NOT_FOUND");
    }

    // Eligible users (PRD Section 16): the creator, a verified buyer
    // (completed purchase), or any authenticated user for Free Skills.
    const isCreator = skill.creator_id === req.userId;
    const isVerifiedBuyer = !isCreator && !skill.is_free
      ? await hasCompletedPurchase(req.userId, skill.id)
      : false;
    const isEligible = isCreator || skill.is_free || isVerifiedBuyer;

    if (!isEligible) {
      throw new AppError(
        "You do not have access to download this Skill",
        403,
        "FORBIDDEN"
      );
    }

    await incrementDownloadCount(skill.id);
    await logSkillDownload(req.userId, skill.id);

    const downloadName = `${skill.title.replace(/[^a-z0-9-_]+/gi, "-")}.md`;
    res.download(path.resolve(skill.file_path), downloadName);
  } catch (err) {
    next(err);
  }
}

export async function editSkill(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const skill = await updateSkill(req.params.id, req.userId, req.body);
    sendSuccess(res, toPublicSkill(skill));
  } catch (err) {
    next(err);
  }
}

export async function trending(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = Math.min(Number(req.query.limit ?? 10) || 10, 50);
    const skills = await getTrendingSkills(limit);
    sendSuccess(res, skills.map(toPublicSkill));
  } catch (err) {
    next(err);
  }
}

export async function getPlatforms(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const platforms = await listPlatforms();
    sendSuccess(res, platforms);
  } catch (err) {
    next(err);
  }
}

export async function getCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const categories = await listCategories();
    sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
}
