-- Sessões administrativas emitidas pelo painel: o nonce permite revogar no logout.
CREATE TABLE IF NOT EXISTS cinema_admin_sessions (
  nonce TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS cinema_admin_sessions_expires_at_idx
  ON cinema_admin_sessions (expires_at);
