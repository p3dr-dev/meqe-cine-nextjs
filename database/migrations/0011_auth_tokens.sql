-- Fatia 1 esqueci-senha (P1-2/GT-SEC RT-01..12): tokens opacos por finalidade, hash SHA-256 em repouso.
-- Token cru so existe no link do e-mail (fake em dev); eventos proprios sem PII (RT-09).
ALTER TABLE cinema_users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS cinema_auth_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES cinema_users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('password_reset', 'email_verify')),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  invalidated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS cinema_auth_tokens_user_purpose_expires_idx
  ON cinema_auth_tokens (user_id, purpose, expires_at);
CREATE INDEX IF NOT EXISTS cinema_auth_tokens_expires_idx
  ON cinema_auth_tokens (expires_at);

CREATE TABLE IF NOT EXISTS cinema_auth_token_events (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES cinema_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('reset_requested', 'reset_completed', 'reset_invalid', 'verify_completed', 'verify_invalid')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
