import { pool } from "../database/pool";
import { AppError } from "../middleware/error.middleware";
import { findSkillByIdAnyStatus } from "./skill.service";
import { getCommissionPercentage } from "./settings.service";
import { getPaymentProvider } from "./paymentProviders";
import { PaymentProviderName } from "./paymentProviders/paymentProvider.interface";
import { creditSaleEarnings } from "./wallet.service";

export interface PurchaseRecord {
  id: string;
  buyer_id: string;
  skill_id: string;
  seller_id: string;
  sale_price_amount: string;
  sale_price_currency: "USD" | "IRT";
  commission_rate: string;
  commission_amount: string;
  net_earnings_amount: string;
  payment_provider: string;
  payment_status: string;
  provider_reference: string;
  created_at: Date;
  updated_at: Date;
}

export interface PublicPurchase {
  id: string;
  skillId: string;
  skillTitle: string;
  buyerId: string;
  sellerId: string;
  salePriceAmount: number;
  salePriceCurrency: string;
  commissionRate: number;
  commissionAmount: number;
  netEarningsAmount: number;
  paymentProvider: string;
  paymentStatus: string;
  createdAt: Date;
}

export async function createPurchase(
  buyerId: string,
  skillId: string,
  paymentProviderName: PaymentProviderName
): Promise<PublicPurchase> {
  const skill = await findSkillByIdAnyStatus(skillId);
  if (!skill) {
    throw new AppError("Skill not found", 404, "NOT_FOUND");
  }
  if (skill.is_free) {
    throw new AppError("Free Skills do not require a purchase", 400, "SKILL_IS_FREE");
  }
  if (skill.creator_id === buyerId) {
    throw new AppError("You cannot purchase your own Skill", 400, "CANNOT_BUY_OWN_SKILL");
  }

  const existing = await pool.query(
    "SELECT id FROM purchases WHERE buyer_id = $1 AND skill_id = $2 AND payment_status = 'completed'",
    [buyerId, skillId]
  );
  if ((existing.rowCount ?? 0) > 0) {
    throw new AppError("You already own this Skill", 409, "ALREADY_PURCHASED");
  }

  const provider = getPaymentProvider(paymentProviderName);
  const salePriceAmount = Number(skill.price_amount);
  const salePriceCurrency = skill.price_currency as "USD" | "IRT";

  // Each provider settles in a single currency (PRD Section 10's region
  // split: Iranian Bank Gateway <-> IRT, Cryptocurrency <-> USD). There is
  // no user "region" field yet (Sprint 1/2 schema), so provider choice is
  // constrained by the Skill's price currency instead — see Engineering
  // Report for this assumption.
  if (provider.supportedCurrency !== salePriceCurrency) {
    throw new AppError(
      `This Skill is priced in ${salePriceCurrency}; the ${provider.name} provider only settles in ${provider.supportedCurrency}`,
      400,
      "PROVIDER_CURRENCY_MISMATCH"
    );
  }

  const chargeResult = await provider.charge({
    buyerId,
    amount: salePriceAmount,
    currency: salePriceCurrency,
  });

  const commissionRate = await getCommissionPercentage();
  const commissionAmount = Number((salePriceAmount * (commissionRate / 100)).toFixed(2));
  const netEarningsAmount = Number((salePriceAmount - commissionAmount).toFixed(2));

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const insertResult = await client.query<PurchaseRecord>(
      `INSERT INTO purchases (
         buyer_id, skill_id, seller_id, sale_price_amount, sale_price_currency,
         commission_rate, commission_amount, net_earnings_amount,
         payment_provider, payment_status, provider_reference
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        buyerId,
        skillId,
        skill.creator_id,
        salePriceAmount,
        salePriceCurrency,
        commissionRate,
        commissionAmount,
        netEarningsAmount,
        provider.name,
        chargeResult.success ? "completed" : "failed",
        chargeResult.providerReference,
      ]
    );

    const purchase = insertResult.rows[0];

    if (!chargeResult.success) {
      await client.query("COMMIT");
      throw new AppError(
        chargeResult.failureReason ?? "Payment was declined",
        402,
        "PAYMENT_FAILED"
      );
    }

    await creditSaleEarnings(client, skill.creator_id, netEarningsAmount, salePriceCurrency, purchase.id);

    await client.query("COMMIT");

    return {
      id: purchase.id,
      skillId: skill.id,
      skillTitle: skill.title,
      buyerId: purchase.buyer_id,
      sellerId: purchase.seller_id,
      salePriceAmount: Number(purchase.sale_price_amount),
      salePriceCurrency: purchase.sale_price_currency,
      commissionRate: Number(purchase.commission_rate),
      commissionAmount: Number(purchase.commission_amount),
      netEarningsAmount: Number(purchase.net_earnings_amount),
      paymentProvider: purchase.payment_provider,
      paymentStatus: purchase.payment_status,
      createdAt: purchase.created_at,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function hasCompletedPurchase(buyerId: string, skillId: string): Promise<boolean> {
  const result = await pool.query(
    "SELECT 1 FROM purchases WHERE buyer_id = $1 AND skill_id = $2 AND payment_status = 'completed'",
    [buyerId, skillId]
  );
  return (result.rowCount ?? 0) > 0;
}

const PURCHASE_SELECT = `
  SELECT p.*, s.title AS skill_title
  FROM purchases p
  JOIN skills s ON s.id = p.skill_id
`;

interface PurchaseWithSkillTitle extends PurchaseRecord {
  skill_title: string;
}

function toPublicPurchase(row: PurchaseWithSkillTitle): PublicPurchase {
  return {
    id: row.id,
    skillId: row.skill_id,
    skillTitle: row.skill_title,
    buyerId: row.buyer_id,
    sellerId: row.seller_id,
    salePriceAmount: Number(row.sale_price_amount),
    salePriceCurrency: row.sale_price_currency,
    commissionRate: Number(row.commission_rate),
    commissionAmount: Number(row.commission_amount),
    netEarningsAmount: Number(row.net_earnings_amount),
    paymentProvider: row.payment_provider,
    paymentStatus: row.payment_status,
    createdAt: row.created_at,
  };
}

export async function listPurchasesAsBuyer(buyerId: string): Promise<PublicPurchase[]> {
  const result = await pool.query<PurchaseWithSkillTitle>(
    `${PURCHASE_SELECT} WHERE p.buyer_id = $1 ORDER BY p.created_at DESC`,
    [buyerId]
  );
  return result.rows.map(toPublicPurchase);
}

export async function listSalesAsSeller(sellerId: string): Promise<PublicPurchase[]> {
  const result = await pool.query<PurchaseWithSkillTitle>(
    `${PURCHASE_SELECT} WHERE p.seller_id = $1 ORDER BY p.created_at DESC`,
    [sellerId]
  );
  return result.rows.map(toPublicPurchase);
}
