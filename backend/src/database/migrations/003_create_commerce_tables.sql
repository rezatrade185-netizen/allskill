-- Admin-configurable marketplace commission (PRD Section 11).
-- Stored as a percentage (e.g. '10' = 10%). No live calculation service —
-- a static, admin-editable value, consistent with the exchange rate pattern.
INSERT INTO settings (key, value)
VALUES ('commission_percentage', '10')
ON CONFLICT (key) DO NOTHING;

-- Purchases (PRD Sections 2, 9, 10, 11 — doubles as the "Order" record)
CREATE TABLE IF NOT EXISTS purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id UUID NOT NULL REFERENCES users(id),
    skill_id UUID NOT NULL REFERENCES skills(id),
    seller_id UUID NOT NULL REFERENCES users(id),

    sale_price_amount NUMERIC(14, 2) NOT NULL,
    sale_price_currency VARCHAR(3) NOT NULL CHECK (sale_price_currency IN ('USD', 'IRT')),

    commission_rate NUMERIC(5, 2) NOT NULL,
    commission_amount NUMERIC(14, 2) NOT NULL,
    net_earnings_amount NUMERIC(14, 2) NOT NULL,

    payment_provider VARCHAR(30) NOT NULL CHECK (payment_provider IN ('crypto', 'iranian_gateway')),
    payment_status VARCHAR(20) NOT NULL DEFAULT 'completed' CHECK (
        payment_status IN ('pending', 'completed', 'failed')
    ),
    provider_reference VARCHAR(100) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- A buyer can only hold one completed purchase per Skill.
    UNIQUE (buyer_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_purchases_buyer ON purchases (buyer_id);
CREATE INDEX IF NOT EXISTS idx_purchases_seller ON purchases (seller_id);
CREATE INDEX IF NOT EXISTS idx_purchases_skill ON purchases (skill_id);

DROP TRIGGER IF EXISTS trg_purchases_updated_at ON purchases;
CREATE TRIGGER trg_purchases_updated_at
BEFORE UPDATE ON purchases
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Wallets (PRD Section 12) — one row per user, split by currency since the
-- marketplace supports both USD and IRT (PRD Section 9).
CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id),

    pending_balance_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
    available_balance_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
    total_earnings_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,

    pending_balance_irt NUMERIC(16, 2) NOT NULL DEFAULT 0,
    available_balance_irt NUMERIC(16, 2) NOT NULL DEFAULT 0,
    total_earnings_irt NUMERIC(16, 2) NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_wallets_updated_at ON wallets;
CREATE TRIGGER trg_wallets_updated_at
BEFORE UPDATE ON wallets
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Wallet Transactions (PRD Section 12 — "every wallet transaction must be recorded")
CREATE TABLE IF NOT EXISTS wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),

    type VARCHAR(30) NOT NULL CHECK (
        type IN (
            'sale_earning_pending',
            'pending_to_available',
            'withdrawal_requested',
            'withdrawal_rejected_refund',
            'withdrawal_paid'
        )
    ),
    amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL CHECK (currency IN ('USD', 'IRT')),
    balance_type VARCHAR(20) NOT NULL CHECK (balance_type IN ('pending', 'available')),

    reference_type VARCHAR(20) CHECK (reference_type IN ('purchase', 'withdrawal_request')),
    reference_id UUID,

    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wallet_transactions_user ON wallet_transactions (user_id, created_at DESC);

-- Withdrawal Requests (PRD Section 13)
CREATE TABLE IF NOT EXISTS withdrawal_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),

    amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL CHECK (currency IN ('USD', 'IRT')),
    destination TEXT NOT NULL, -- wallet address or bank information

    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'approved', 'rejected', 'paid')
    ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_user ON withdrawal_requests (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_status ON withdrawal_requests (status);

DROP TRIGGER IF EXISTS trg_withdrawal_requests_updated_at ON withdrawal_requests;
CREATE TRIGGER trg_withdrawal_requests_updated_at
BEFORE UPDATE ON withdrawal_requests
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
