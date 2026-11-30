CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS api_usage (
  id          BIGSERIAL PRIMARY KEY,
  user_id     INT REFERENCES users(id) ON DELETE CASCADE,
  method      TEXT NOT NULL,
  endpoint    TEXT NOT NULL,
  status_code INT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS watch_rules (
  id              SERIAL PRIMARY KEY,
  user_id         INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  input_text      TEXT NOT NULL,
  variant_id      TEXT NOT NULL,
  condition       TEXT NOT NULL CHECK (condition IN ('back_in_stock', 'price_below', 'any_price_drop')),
  threshold_cents INT CHECK (threshold_cents > 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Watches are tied to a real Shopify product (added for the Chrome extension)
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS shop_domain     TEXT;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS product_id      TEXT;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS product_handle  TEXT;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS product_title   TEXT;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS variant_title   TEXT;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS currency        TEXT;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS start_price_cents INT;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS last_price_cents  INT;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS last_available    BOOLEAN;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS last_checked_at   TIMESTAMPTZ;
ALTER TABLE watch_rules ADD COLUMN IF NOT EXISTS triggered_at      TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS watch_rules_user_idx ON watch_rules (user_id);

-- Triggered alerts, picked up by the Chrome extension (chrome.notifications)
CREATE TABLE IF NOT EXISTS alerts (
  id          BIGSERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rule_id     INT REFERENCES watch_rules(id) ON DELETE CASCADE,
  message     TEXT NOT NULL,
  url         TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  seen_at     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS alerts_user_unseen_idx ON alerts (user_id) WHERE seen_at IS NULL;

-- Display name shown in the admin dashboard (optional: the extension registers without one)
ALTER TABLE users ADD COLUMN IF NOT EXISTS name TEXT;

-- Every request is logged (admin endpoint stats); only "counted" ones use the 20 free calls.
-- Auth (register/login/logout/token), health, docs and CORS preflights are not counted.
ALTER TABLE api_usage ADD COLUMN IF NOT EXISTS counted BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX IF NOT EXISTS api_usage_user_counted_idx ON api_usage (user_id) WHERE counted;
-- Backfill rows logged before the "counted" column existed (idempotent)
UPDATE api_usage SET counted = FALSE
WHERE counted AND (endpoint IN ('/api/v1/auth/register', '/api/v1/auth/login', '/api/v1/auth/token',
                                '/api/v1/auth/logout', '/api/v1/health', '(unmatched)')
                   OR method = 'OPTIONS');
