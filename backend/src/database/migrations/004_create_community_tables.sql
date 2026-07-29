-- Reviews (PRD Section 19)
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    skill_id UUID NOT NULL REFERENCES skills(id),
    reviewer_id UUID NOT NULL REFERENCES users(id),
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- One review per user per Skill.
    UNIQUE (skill_id, reviewer_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_skill ON reviews (skill_id);

DROP TRIGGER IF EXISTS trg_reviews_updated_at ON reviews;
CREATE TRIGGER trg_reviews_updated_at
BEFORE UPDATE ON reviews
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Follows (PRD Section 20)
CREATE TABLE IF NOT EXISTS follows (
    follower_id UUID NOT NULL REFERENCES users(id),
    followed_id UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (follower_id, followed_id),
    CHECK (follower_id != followed_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_followed ON follows (followed_id);
CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows (follower_id);

-- Per-user download log. Needed to determine Free Skill review eligibility
-- (PRD Section 19: "only users who downloaded the Skill") and to compute
-- "Recent Downloads" for Trending (PRD Section 22); the existing
-- skills.download_count is an aggregate counter only and cannot answer
-- either question.
CREATE TABLE IF NOT EXISTS skill_downloads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    skill_id UUID NOT NULL REFERENCES skills(id),
    downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_downloads_user_skill ON skill_downloads (user_id, skill_id);
CREATE INDEX IF NOT EXISTS idx_skill_downloads_skill_time ON skill_downloads (skill_id, downloaded_at DESC);

-- Skill Requests Marketplace (PRD Section 24)
CREATE TABLE IF NOT EXISTS skill_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    category_id UUID NOT NULL REFERENCES categories(id),
    platform_id UUID NOT NULL REFERENCES platforms(id),
    suggested_budget_amount NUMERIC(14, 2),
    suggested_budget_currency VARCHAR(3) CHECK (suggested_budget_currency IN ('USD', 'IRT')),
    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_requests_status ON skill_requests (status);
CREATE INDEX IF NOT EXISTS idx_skill_requests_platform_category ON skill_requests (platform_id, category_id);

DROP TRIGGER IF EXISTS trg_skill_requests_updated_at ON skill_requests;
CREATE TRIGGER trg_skill_requests_updated_at
BEFORE UPDATE ON skill_requests
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- A Skill may optionally fulfill a Skill Request (PRD Section 24: "the
-- creator may optionally link it to an existing Skill Request" and
-- "Multiple Skills may fulfill the same Request" — a plain nullable FK
-- supports both without a join table).
ALTER TABLE skills ADD COLUMN IF NOT EXISTS fulfills_request_id UUID REFERENCES skill_requests(id);
CREATE INDEX IF NOT EXISTS idx_skills_fulfills_request ON skills (fulfills_request_id);

-- Trending (PRD Section 22) — admin-configurable scoring weights. Static,
-- DB-backed values, consistent with the exchange-rate/commission pattern;
-- no dynamic or AI-based ranking.
INSERT INTO settings (key, value) VALUES ('trending_download_weight', '1')
    ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('trending_sales_weight', '5')
    ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('trending_rating_weight', '2')
    ON CONFLICT (key) DO NOTHING;
