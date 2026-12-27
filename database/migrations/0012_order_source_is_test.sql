-- P1-9 (Dados/Produto): origem e marcador de teste no pedido. Aditiva: legado nasce unknown/false.
ALTER TABLE cinema_orders
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'unknown'
  CHECK (source IN ('web', 'box_office', 'e2e', 'seed', 'import', 'unknown'));
ALTER TABLE cinema_orders
  ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT FALSE;
