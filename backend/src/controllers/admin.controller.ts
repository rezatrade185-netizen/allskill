import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../utils/response";
import * as admin from "../services/admin.service";

// --- Users ---

export async function listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Number(req.query.page ?? 1) || 1;
    const pageSize = Math.min(Number(req.query.pageSize ?? 20) || 20, 100);
    const search = typeof req.query.search === "string" ? req.query.search : undefined;

    const { users, total } = await admin.listUsersForAdmin(page, pageSize, search);
    sendSuccess(res, {
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        username: u.username,
        displayName: u.display_name,
        isAdmin: u.is_admin,
        isDeactivated: u.deleted_at !== null,
        createdAt: u.created_at,
      })),
      pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) || 1 },
    });
  } catch (err) {
    next(err);
  }
}

export async function deactivateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await admin.setUserDeactivated(req.params.id, true);
    sendSuccess(res, { deactivated: true });
  } catch (err) {
    next(err);
  }
}

export async function reactivateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await admin.setUserDeactivated(req.params.id, false);
    sendSuccess(res, { deactivated: false });
  } catch (err) {
    next(err);
  }
}

// --- Skills ---

export async function listSkills(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Number(req.query.page ?? 1) || 1;
    const pageSize = Math.min(Number(req.query.pageSize ?? 20) || 20, 100);
    const search = typeof req.query.search === "string" ? req.query.search : undefined;

    const { skills, total } = await admin.listSkillsForAdmin(page, pageSize, search);
    sendSuccess(res, {
      skills: skills.map((s) => ({
        id: s.id,
        title: s.title,
        status: s.status,
        isFree: s.is_free,
        priceAmount: Number(s.price_amount),
        priceCurrency: s.price_currency,
        downloadCount: s.download_count,
        isDeleted: s.deleted_at !== null,
        creatorUsername: s.creator_username,
        platform: s.platform_name,
        category: s.category_name,
        createdAt: s.created_at,
      })),
      pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) || 1 },
    });
  } catch (err) {
    next(err);
  }
}

export async function unpublishSkill(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await admin.adminSetSkillStatus(req.params.id, "unpublished");
    sendSuccess(res, { status: "unpublished" });
  } catch (err) {
    next(err);
  }
}

export async function republishSkill(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await admin.adminSetSkillStatus(req.params.id, "published");
    sendSuccess(res, { status: "published" });
  } catch (err) {
    next(err);
  }
}

export async function deleteSkill(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await admin.adminSoftDeleteSkill(req.params.id);
    sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
}

// --- Duplicate review queue ---

export async function listDuplicateFlags(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const flags = await admin.listDuplicateFlags(status);
    sendSuccess(
      res,
      flags.map((f) => ({
        id: f.id,
        skillId: f.skill_id,
        skillTitle: f.skill_title,
        similarSkillId: f.similar_skill_id,
        similarSkillTitle: f.similar_skill_title,
        similarityScore: Number(f.similarity_score),
        status: f.status,
        createdAt: f.created_at,
      }))
    );
  } catch (err) {
    next(err);
  }
}

export async function resolveDuplicateFlag(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status } = req.body as { status: "reviewed_ok" | "reviewed_duplicate" };
    await admin.resolveDuplicateFlag(req.params.id, status);
    sendSuccess(res, { status });
  } catch (err) {
    next(err);
  }
}

// --- Categories & Platforms ---

export async function listCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await admin.listCatalog("categories"));
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name } = req.body as { name: string };
    sendSuccess(res, await admin.createCatalogEntry("categories", name), 201);
  } catch (err) {
    next(err);
  }
}

export async function setCategoryActive(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { isActive } = req.body as { isActive: boolean };
    await admin.setCatalogEntryActive("categories", req.params.id, isActive);
    sendSuccess(res, { isActive });
  } catch (err) {
    next(err);
  }
}

export async function listPlatforms(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await admin.listCatalog("platforms"));
  } catch (err) {
    next(err);
  }
}

export async function createPlatform(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name } = req.body as { name: string };
    sendSuccess(res, await admin.createCatalogEntry("platforms", name), 201);
  } catch (err) {
    next(err);
  }
}

export async function setPlatformActive(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { isActive } = req.body as { isActive: boolean };
    await admin.setCatalogEntryActive("platforms", req.params.id, isActive);
    sendSuccess(res, { isActive });
  } catch (err) {
    next(err);
  }
}

// --- Stats ---

export async function getStats(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await admin.getMarketplaceStats());
  } catch (err) {
    next(err);
  }
}

// --- Reviews ---

export async function deleteReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await admin.adminDeleteReview(req.params.id);
    sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
}
