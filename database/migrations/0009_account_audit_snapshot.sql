-- A auditoria sobrevive à exclusão da conta alvo: guarda nome/e-mail no momento da ação
-- e deixa target_user_id nulo quando a conta é removida.
ALTER TABLE cinema_account_audit ALTER COLUMN target_user_id DROP NOT NULL;
ALTER TABLE cinema_account_audit DROP CONSTRAINT cinema_account_audit_target_user_id_fkey;
ALTER TABLE cinema_account_audit ADD CONSTRAINT cinema_account_audit_target_user_id_fkey
  FOREIGN KEY (target_user_id) REFERENCES cinema_users(id) ON DELETE SET NULL;
ALTER TABLE cinema_account_audit ADD COLUMN IF NOT EXISTS target_email TEXT;
ALTER TABLE cinema_account_audit ADD COLUMN IF NOT EXISTS target_name TEXT;
