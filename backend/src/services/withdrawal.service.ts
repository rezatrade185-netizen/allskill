import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";
import { getUsdToIrtRate } from "./settings.service";
import {
  Currency,
  recordWithdrawalPaid,
  refundWithdrawalFunds,
  reserveWithdrawalFunds,
} from "./wallet.service";

// PRD Section 13 — Minimum withdrawal amount: $10 (or IRT equivalent).
const MIN_WITHDRAWAL_USD = 10;

export interface WithdrawalRecord {
  id: string;
  user_id: string;
  amount: string;
  currency: Currency;
  destination: string;
  status: string;
  created_at: Date;
  updated_at: Date;
}

export interface PublicWithdrawal {
  id: string;
  amount: number;
  currency: string;
  destination: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

function toPublicWithdrawal(row: WithdrawalRecord): PublicWithdrawal {
  return {
    id: row.id,
    amount: Number(row.amount),
    currency: row.currency,
    destination: row.destination,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function requestWithdrawal(
  userId: string,
  amount: number,
  currency: Currency,
  destination: string
): Promise<PublicWithdrawal> {
  const minAmount =
    currency === "USD" ? MIN_WITHDRAWAL_USD : MIN_WITHDRAWAL_USD * (await getUsdToIrtRate());

  if (amount < minAmount) {
    const message =
      currency === "USD"
        ? `Minimum withdrawal is $${MIN_WITHDRAWAL_USD} USD`
        : `Minimum withdrawal is $${MIN_WITHDRAWAL_USD} USD (or the equivalent ${minAmount.toLocaleString()} IRT)`;
    throw new AppError(message, 400, "BELOW_MINIMUM_WITHDRAWAL");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const insertResult = await client.query<WithdrawalRecord>(
      `INSERT INTO withdrawal_requests (user_id, amount, currency, destination)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, amount, currency, destination]
    );
    const withdrawal = insertResult.rows[0];

    // Reserve the funds immediately so they cannot be double-spent while
    // the request is pending administrator review.
    await reserveWithdrawalFunds(client, userId, amount, currency, withdrawal.id);

    await client.query("COMMIT");
    return toPublicWithdrawal(withdrawal);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function listWithdrawalsForUser(userId: string): Promise<PublicWithdrawal[]> {
  const result = await pool.query<WithdrawalRecord>(
    "SELECT * FROM withdrawal_requests WHERE user_id = $1 ORDER BY created_at DESC",
    [userId]
  );
  return result.rows.map(toPublicWithdrawal);
}

interface WithdrawalWithUser extends WithdrawalRecord {
  username: string;
}

/** Admin view across all users' withdrawal requests (PRD Section 32: "Withdrawal Requests"). */
export async function listAllWithdrawals(status?: WithdrawalStatus): Promise<
  (PublicWithdrawal & { username: string })[]
> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  if (status) {
    conditions.push("wr.status = $1");
    values.push(status);
  }
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await pool.query<WithdrawalWithUser>(
    `SELECT wr.*, u.username
     FROM withdrawal_requests wr
     JOIN users u ON u.id = wr.user_id
     ${whereClause}
     ORDER BY wr.created_at DESC`,
    values
  );

  return result.rows.map((row) => ({ ...toPublicWithdrawal(row), username: row.username }));
}

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending: ["approved", "rejected"],
  approved: ["paid"],
};

export type WithdrawalStatus = "pending" | "approved" | "rejected" | "paid";

export async function updateWithdrawalStatus(
  withdrawalId: string,
  newStatus: WithdrawalStatus
): Promise<PublicWithdrawal> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existingResult = await client.query<WithdrawalRecord>(
      "SELECT * FROM withdrawal_requests WHERE id = $1 FOR UPDATE",
      [withdrawalId]
    );
    const withdrawal = existingResult.rows[0];
    if (!withdrawal) {
      throw new AppError("Withdrawal request not found", 404, "NOT_FOUND");
    }

    const allowedNext = ALLOWED_TRANSITIONS[withdrawal.status] ?? [];
    if (!allowedNext.includes(newStatus)) {
      throw new AppError(
        `Cannot transition a ${withdrawal.status} withdrawal to ${newStatus}`,
        400,
        "INVALID_STATUS_TRANSITION"
      );
    }

    const updateResult = await client.query<WithdrawalRecord>(
      "UPDATE withdrawal_requests SET status = $1 WHERE id = $2 RETURNING *",
      [newStatus, withdrawalId]
    );
    const updated = updateResult.rows[0];

    if (newStatus === "rejected") {
      await refundWithdrawalFunds(
        client,
        withdrawal.user_id,
        Number(withdrawal.amount),
        withdrawal.currency,
        withdrawal.id
      );
    } else if (newStatus === "paid") {
      await recordWithdrawalPaid(
        client,
        withdrawal.user_id,
        Number(withdrawal.amount),
        withdrawal.currency,
        withdrawal.id
      );
    }

    await client.query("COMMIT");
    return toPublicWithdrawal(updated);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
