-- Auditoria das ações da equipe sobre contas de usuários.
CREATE TABLE IF NOT EXISTS cinema_account_audit (
  id BIGSERIAL PRIMARY KEY,
  actor TEXT NOT NULL,
  target_user_id UUID NOT NULL REFERENCES cinema_users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cinema_account_audit_target_idx ON cinema_account_audit (target_user_id, created_at DESC);
