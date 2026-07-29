import { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import { sendSuccess } from "../utils/response";
import {
  closeSkillRequest,
  createSkillRequest,
  findSkillRequestById,
  listSkillRequests,
  ListSkillRequestsFilters,
} from "../services/skillRequest.service";

export async function createRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const request = await createSkillRequest(req.userId, req.body);
    sendSuccess(res, request, 201);
  } catch (err) {
    next(err);
  }
}

export async function listRequests(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filters = req.validatedQuery as ListSkillRequestsFilters;
    const result = await listSkillRequests(filters);
    sendSuccess(res, {
      requests: result.requests,
      pagination: {
        total: result.total,
        page: filters.page,
        pageSize: filters.pageSize,
        totalPages: Math.ceil(result.total / filters.pageSize) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const request = await findSkillRequestById(req.params.id);
    if (!request) {
      throw new AppError("Skill Request not found", 404, "NOT_FOUND");
    }
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}

export async function closeRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    const request = await closeSkillRequest(req.params.id, req.userId);
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}
