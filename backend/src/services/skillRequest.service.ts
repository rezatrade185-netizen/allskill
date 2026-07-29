import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";
import { categoryExists, platformExists } from "./lookup.service";

export interface SkillRequestRecord {
  id: string;
  requester_id: string;
  title: string;
  description: string;
  category_id: string;
  platform_id: string;
  suggested_budget_amount: string | null;
  suggested_budget_currency: string | null;
  status: string;
  created_at: Date;
  updated_at: Date;
}

interface SkillRequestWithRelations extends SkillRequestRecord {
  requester_username: string;
  requester_display_name: string;
  category_name: string;
  platform_name: string;
}

export interface FulfillingSkill {
  id: string;
  title: string;
  creatorUsername: string;
}

export interface PublicSkillRequest {
  id: string;
  title: string;
  description: string;
  category: { id: string; name: string };
  platform: { id: string; name: string };
  requester: { id: string; username: string; displayName: string };
  suggestedBudgetAmount: number | null;
  suggestedBudgetCurrency: string | null;
  status: string;
  fulfillingSkills: FulfillingSkill[];
  createdAt: Date;
}

const REQUEST_SELECT = `
  SELECT sr.*, u.username AS requester_username, u.display_name AS requester_display_name,
         c.name AS category_name, p.name AS platform_name
  FROM skill_requests sr
  JOIN users u ON u.id = sr.requester_id
  JOIN categories c ON c.id = sr.category_id
  JOIN platforms p ON p.id = sr.platform_id
`;

async function attachFulfillingSkills(
  requests: SkillRequestWithRelations[]
): Promise<PublicSkillRequest[]> {
  if (requests.length === 0) return [];

  const ids = requests.map((r) => r.id);
  const skillsResult = await pool.query<{
    id: string;
    title: string;
    fulfills_request_id: string;
    creator_username: string;
  }>(
    `SELECT s.id, s.title, s.fulfills_request_id, u.username AS creator_username
     FROM skills s JOIN users u ON u.id = s.creator_id
     WHERE s.fulfills_request_id = ANY($1) AND s.deleted_at IS NULL AND s.status = 'published'`,
    [ids]
  );

  const byRequest = new Map<string, FulfillingSkill[]>();
  for (const row of skillsResult.rows) {
    const list = byRequest.get(row.fulfills_request_id) ?? [];
    list.push({ id: row.id, title: row.title, creatorUsername: row.creator_username });
    byRequest.set(row.fulfills_request_id, list);
  }

  return requests.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: { id: r.category_id, name: r.category_name },
    platform: { id: r.platform_id, name: r.platform_name },
    requester: {
      id: r.requester_id,
      username: r.requester_username,
      displayName: r.requester_display_name,
    },
    suggestedBudgetAmount:
      r.suggested_budget_amount !== null ? Number(r.suggested_budget_amount) : null,
    suggestedBudgetCurrency: r.suggested_budget_currency,
    status: r.status,
    fulfillingSkills: byRequest.get(r.id) ?? [],
    createdAt: r.created_at,
  }));
}

export interface CreateSkillRequestInput {
  title: string;
  description: string;
  categoryId: string;
  platformId: string;
  suggestedBudgetAmount?: number;
  suggestedBudgetCurrency?: "USD" | "IRT";
}

export async function createSkillRequest(
  requesterId: string,
  input: CreateSkillRequestInput
): Promise<PublicSkillRequest> {
  if (!(await platformExists(input.platformId))) {
    throw new AppError("Invalid platform", 400, "INVALID_PLATFORM");
  }
  if (!(await categoryExists(input.categoryId))) {
    throw new AppError("Invalid category", 400, "INVALID_CATEGORY");
  }

  const result = await pool.query<{ id: string }>(
    `INSERT INTO skill_requests
       (requester_id, title, description, category_id, platform_id,
        suggested_budget_amount, suggested_budget_currency)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     RETURNING id`,
    [
      requesterId,
      input.title,
      input.description,
      input.categoryId,
      input.platformId,
      input.suggestedBudgetAmount ?? null,
      input.suggestedBudgetCurrency ?? null,
    ]
  );

  const request = await findSkillRequestById(result.rows[0].id);
  if (!request) {
    throw new AppError("Failed to load created Skill Request", 500, "INTERNAL_ERROR");
  }
  return request;
}

export async function findSkillRequestById(id: string): Promise<PublicSkillRequest | null> {
  const result = await pool.query<SkillRequestWithRelations>(
    `${REQUEST_SELECT} WHERE sr.id = $1`,
    [id]
  );
  if (!result.rows[0]) return null;
  const [withSkills] = await attachFulfillingSkills([result.rows[0]]);
  return withSkills;
}

export interface ListSkillRequestsFilters {
  status?: "open" | "fulfilled" | "closed";
  platform?: string;
  category?: string;
  page: number;
  pageSize: number;
}

export async function listSkillRequests(
  filters: ListSkillRequestsFilters
): Promise<{ requests: PublicSkillRequest[]; total: number }> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (filters.status) {
    conditions.push(`sr.status = $${i++}`);
    values.push(filters.status);
  }
  if (filters.platform) {
    conditions.push(`p.slug = $${i++}`);
    values.push(filters.platform);
  }
  if (filters.category) {
    conditions.push(`c.slug = $${i++}`);
    values.push(filters.category);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (filters.page - 1) * filters.pageSize;

  const countResult = await pool.query<{ count: string }>(
    `SELECT COUNT(*) FROM skill_requests sr
     JOIN platforms p ON p.id = sr.platform_id
     JOIN categories c ON c.id = sr.category_id
     ${whereClause}`,
    values
  );

  const dataResult = await pool.query<SkillRequestWithRelations>(
    `${REQUEST_SELECT} ${whereClause}
     ORDER BY sr.created_at DESC
     LIMIT $${i} OFFSET $${i + 1}`,
    [...values, filters.pageSize, offset]
  );

  const requests = await attachFulfillingSkills(dataResult.rows);
  return { requests, total: Number(countResult.rows[0].count) };
}

/** The requester may close their own still-open request (PRD Section 24 status model). */
export async function closeSkillRequest(
  requestId: string,
  requesterId: string
): Promise<PublicSkillRequest> {
  const existing = await pool.query<{ requester_id: string; status: string }>(
    "SELECT requester_id, status FROM skill_requests WHERE id = $1",
    [requestId]
  );
  const current = existing.rows[0];
  if (!current) {
    throw new AppError("Skill Request not found", 404, "NOT_FOUND");
  }
  if (current.requester_id !== requesterId) {
    throw new AppError("You can only close your own Skill Request", 403, "FORBIDDEN");
  }
  if (current.status !== "open") {
    throw new AppError(`Cannot close a ${current.status} Skill Request`, 400, "INVALID_STATUS");
  }

  await pool.query("UPDATE skill_requests SET status = 'closed' WHERE id = $1", [requestId]);

  const updated = await findSkillRequestById(requestId);
  if (!updated) {
    throw new AppError("Skill Request not found", 404, "NOT_FOUND");
  }
  return updated;
}
