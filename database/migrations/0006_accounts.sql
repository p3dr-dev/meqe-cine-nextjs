-- Contas de administradores e consumidores, com sessões revogáveis.
CREATE TABLE IF NOT EXISTS cinema_users (
  id UUID PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(13),
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'customer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cinema_user_sessions (
  nonce TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES cinema_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cinema_user_sessions_user_idx ON cinema_user_sessions (user_id);
CREATE INDEX IF NOT EXISTS cinema_user_sessions_expires_idx ON cinema_user_sessions (expires_at);

-- Pedido feito por um usuário logado fica vinculado à conta.
ALTER TABLE cinema_orders ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES cinema_users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS cinema_orders_user_idx ON cinema_orders (user_id);
