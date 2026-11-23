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
