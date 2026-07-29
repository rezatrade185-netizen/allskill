-- Settings: simple key/value store for admin-configurable values
-- (e.g. the USD -> IRT exchange rate). No live FX API is used per PRD/ARCHITECTURE.
CREATE TABLE IF NOT EXISTS settings (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_settings_updated_at ON settings;
CREATE TRIGGER trg_settings_updated_at
BEFORE UPDATE ON settings
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Seed the admin-configurable exchange rate (1 USD = N IRT).
-- Administrators can change this value later; no live FX lookups are performed.
INSERT INTO settings (key, value)
VALUES ('usd_to_irt_rate', '850000')
ON CONFLICT (key) DO NOTHING;

-- Platforms (PRD Section 7) — configurable list
CREATE TABLE IF NOT EXISTS platforms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    slug VARCHAR(50) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_platforms_updated_at ON platforms;
CREATE TRIGGER trg_platforms_updated_at
BEFORE UPDATE ON platforms
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

INSERT INTO platforms (name, slug) VALUES
    ('Claude', 'claude'),
    ('ChatGPT', 'chatgpt'),
    ('Cursor', 'cursor'),
    ('Gemini', 'gemini'),
    ('Other', 'other')
ON CONFLICT (name) DO NOTHING;

-- Categories (PRD Section 8) — configurable list
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    slug VARCHAR(50) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON categories;
CREATE TRIGGER trg_categories_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

INSERT INTO categories (name, slug) VALUES
    ('Development', 'development'),
    ('Productivity', 'productivity'),
    ('Writing', 'writing'),
    ('Marketing', 'marketing'),
    ('Education', 'education'),
    ('Business', 'business'),
    ('Automation', 'automation'),
    ('Design', 'design'),
    ('Other', 'other')
ON CONFLICT (name) DO NOTHING;

-- Skills (PRD Sections 6, 9, 15, 16, 23)
CREATE TABLE IF NOT EXISTS skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    cover_image_url TEXT,
    platform_id UUID NOT NULL REFERENCES platforms(id),
    category_id UUID NOT NULL REFERENCES categories(id),
    license VARCHAR(20) NOT NULL CHECK (license IN ('Personal', 'Commercial', 'Team')),

    is_free BOOLEAN NOT NULL DEFAULT FALSE,
    price_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    price_currency VARCHAR(3) NOT NULL DEFAULT 'USD' CHECK (price_currency IN ('USD', 'IRT')),

    -- Skill Versioning (PRD Section 23)
    current_version VARCHAR(30) NOT NULL DEFAULT '1.0.0',
    release_notes TEXT NOT NULL DEFAULT 'Initial release.',
    update_policy VARCHAR(40) NOT NULL DEFAULT 'Free Updates Forever' CHECK (
        update_policy IN (
            'Free Updates Forever',
            'Free Updates Until Skill Price Reaches $10',
            'Paid Upgrades',
            'Major Versions Only'
        )
    ),

    -- Uploaded markdown file (PRD Section 16 — never publicly accessible)
    file_path TEXT NOT NULL,
    file_hash VARCHAR(64) NOT NULL,
    normalized_hash VARCHAR(64) NOT NULL,
    file_size_bytes INTEGER NOT NULL,

    download_count INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'unpublished')),

    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skills_creator ON skills (creator_id);
CREATE INDEX IF NOT EXISTS idx_skills_platform ON skills (platform_id);
CREATE INDEX IF NOT EXISTS idx_skills_category ON skills (category_id);
CREATE INDEX IF NOT EXISTS idx_skills_status ON skills (status);
CREATE INDEX IF NOT EXISTS idx_skills_created_at ON skills (created_at DESC);
-- Used by Duplicate Detection Stage 1/2 (same-creator exact/normalized match)
CREATE INDEX IF NOT EXISTS idx_skills_creator_file_hash ON skills (creator_id, file_hash);
CREATE INDEX IF NOT EXISTS idx_skills_creator_normalized_hash ON skills (creator_id, normalized_hash);
-- Used by Duplicate Detection Stage 3 (same platform + category only)
CREATE INDEX IF NOT EXISTS idx_skills_platform_category ON skills (platform_id, category_id);

DROP TRIGGER IF EXISTS trg_skills_updated_at ON skills;
CREATE TRIGGER trg_skills_updated_at
BEFORE UPDATE ON skills
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Duplicate Detection Stage 3 review queue (PRD Section 17)
CREATE TABLE IF NOT EXISTS duplicate_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    skill_id UUID NOT NULL REFERENCES skills(id),
    similar_skill_id UUID NOT NULL REFERENCES skills(id),
    similarity_score NUMERIC(5, 4) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending_review' CHECK (
        status IN ('pending_review', 'reviewed_ok', 'reviewed_duplicate')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_duplicate_flags_skill ON duplicate_flags (skill_id);
CREATE INDEX IF NOT EXISTS idx_duplicate_flags_status ON duplicate_flags (status);
