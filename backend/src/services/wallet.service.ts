import { PoolClient } from "pg";
import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";

export type Currency = "USD" | "IRT";

export interface WalletRecord {
  id: string;
  user_id: string;
  pending_balance_usd: string;
  available_balance_usd: string;
  total_earnings_usd: string;
  pending_balance_irt: string;
  available_balance_irt: string;
  total_earnings_irt: string;
  created_at: Date;
  updated_at: Date;
}

export interface PublicWallet {
  usd: { pending: number; available: number; totalEarnings: number };
  irt: { pending: number; available: number; totalEarnings: number };
}

export function toPublicWallet(wallet: WalletRecord): PublicWallet {
  return {
    usd: {
      pending: Number(wallet.pending_balance_usd),
      available: Number(wallet.available_balance_usd),
      totalEarnings: Number(wallet.total_earnings_usd),
    },
    irt: {
      pending: Number(wallet.pending_balance_irt),
      available: Number(wallet.available_balance_irt),
      totalEarnings: Number(wallet.total_earnings_irt),
    },
  };
}

/** Ensures a wallet row exists for the user, creating one lazily if needed. */
export async function getOrCreateWallet(
  userId: string,
  client: PoolClient | typeof pool = pool
): Promise<WalletRecord> {
  const existing = await client.query<WalletRecord>(
    "SELECT * FROM wallets WHERE user_id = $1",
    [userId]
  );
  if (existing.rows[0]) {
    return existing.rows[0];
  }

  const created = await client.query<WalletRecord>(
    "INSERT INTO wallets (user_id) VALUES ($1) RETURNING *",
    [userId]
  );
  return created.rows[0];
}

function columnsFor(currency: Currency) {
  return currency === "USD"
    ? { pending: "pending_balance_usd", available: "available_balance_usd", total: "total_earnings_usd" }
    : { pending: "pending_balance_irt", available: "available_balance_irt", total: "total_earnings_irt" };
}

/**
 * Credits a seller's earnings for a completed sale. Per PRD Section 12
 * ("Pending Balance becomes Available Balance according to the payout
 * rules"), earnings are first recorded as Pending and then moved to
 * Available in the same operation, since the PRD does not define a holding
 * period for MVP — see the Engineering Report for this assumption. Both
 * ledger entries are recorded for a full audit trail regardless.
 */
export async function creditSaleEarnings(
  client: PoolClient,
  sellerId: string,
  amount: number,
  currency: Currency,
  purchaseId: string
): Promise<void> {
  await getOrCreateWallet(sellerId, client);
  const cols = columnsFor(currency);

  await client.query(
    `UPDATE wallets
     SET ${cols.pending} = ${cols.pending} + $1,
         ${cols.total} = ${cols.total} + $1
     WHERE user_id = $2`,
    [amount, sellerId]
  );
  await client.query(
    `INSERT INTO wallet_transactions
       (user_id, type, amount, currency, balance_type, reference_type, reference_id, description)
     VALUES ($1, 'sale_earning_pending', $2, $3, 'pending', 'purchase', $4, 'Net earnings from a Skill sale')`,
    [sellerId, amount, currency, purchaseId]
  );

  await client.query(
    `UPDATE wallets
     SET ${cols.pending} = ${cols.pending} - $1,
         ${cols.available} = ${cols.available} + $1
     WHERE user_id = $2`,
    [amount, sellerId]
  );
  await client.query(
    `INSERT INTO wallet_transactions
       (user_id, type, amount, currency, balance_type, reference_type, reference_id, description)
     VALUES ($1, 'pending_to_available', $2, $3, 'available', 'purchase', $4, 'Earnings released to Available Balance')`,
    [sellerId, amount, currency, purchaseId]
  );
}

/** Reserves funds for a withdrawal request by deducting from Available Balance. */
export async function reserveWithdrawalFunds(
  client: PoolClient,
  userId: string,
  amount: number,
  currency: Currency,
  withdrawalId: string
): Promise<void> {
  const cols = columnsFor(currency);
  const wallet = await getOrCreateWallet(userId, client);
  const available =
    currency === "USD" ? Number(wallet.available_balance_usd) : Number(wallet.available_balance_irt);

  if (amount > available) {
    throw new AppError("Insufficient available balance", 400, "INSUFFICIENT_BALANCE");
  }

  await client.query(
    `UPDATE wallets SET ${cols.available} = ${cols.available} - $1 WHERE user_id = $2`,
    [amount, userId]
  );
  await client.query(
    `INSERT INTO wallet_transactions
       (user_id, type, amount, currency, balance_type, reference_type, reference_id, description)
     VALUES ($1, 'withdrawal_requested', $2, $3, 'available', 'withdrawal_request', $4, 'Funds reserved for withdrawal request')`,
    [userId, -amount, currency, withdrawalId]
  );
}

/** Refunds reserved funds back to Available Balance when a withdrawal is rejected. */
export async function refundWithdrawalFunds(
  client: PoolClient,
  userId: string,
  amount: number,
  currency: Currency,
  withdrawalId: string
): Promise<void> {
  const cols = columnsFor(currency);

  await client.query(
    `UPDATE wallets SET ${cols.available} = ${cols.available} + $1 WHERE user_id = $2`,
    [amount, userId]
  );
  await client.query(
    `INSERT INTO wallet_transactions
       (user_id, type, amount, currency, balance_type, reference_type, reference_id, description)
     VALUES ($1, 'withdrawal_rejected_refund', $2, $3, 'available', 'withdrawal_request', $4, 'Withdrawal rejected — funds returned')`,
    [userId, amount, currency, withdrawalId]
  );
}

export async function recordWithdrawalPaid(
  client: PoolClient,
  userId: string,
  amount: number,
  currency: Currency,
  withdrawalId: string
): Promise<void> {
  await client.query(
    `INSERT INTO wallet_transactions
       (user_id, type, amount, currency, balance_type, reference_type, reference_id, description)
     VALUES ($1, 'withdrawal_paid', $2, $3, 'available', 'withdrawal_request', $4, 'Withdrawal marked as paid')`,
    [userId, -amount, currency, withdrawalId]
  );
}

export interface WalletTransactionRecord {
  id: string;
  type: string;
  amount: string;
  currency: Currency;
  balance_type: string;
  reference_type: string | null;
  reference_id: string | null;
  description: string | null;
  created_at: Date;
}

export async function listWalletTransactions(
  userId: string,
  page: number,
  pageSize: number
): Promise<{ transactions: WalletTransactionRecord[]; total: number }> {
  const offset = (page - 1) * pageSize;

  const countResult = await pool.query<{ count: string }>(
    "SELECT COUNT(*) FROM wallet_transactions WHERE user_id = $1",
    [userId]
  );
  const dataResult = await pool.query<WalletTransactionRecord>(
    `SELECT * FROM wallet_transactions WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, pageSize, offset]
  );

  return { transactions: dataResult.rows, total: Number(countResult.rows[0].count) };
}
