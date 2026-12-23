ALTER TABLE cinema_screenings
  ALTER COLUMN sales_enabled SET DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS cinema_orders_expiry_idx
  ON cinema_orders (expires_at) WHERE status = 'held';

UPDATE cinema_screenings
SET sales_enabled = FALSE
WHERE id IN (
  '17-12-2026-16h30', '17-12-2026-20h00',
  '18-12-2026-17h30', '18-12-2026-21h00',
  '19-12-2026-17h30', '19-12-2026-21h00',
  '20-12-2026-16h30', '20-12-2026-20h00',
  '21-12-2026-16h30', '21-12-2026-20h00',
  '22-12-2026-16h30', '22-12-2026-20h00',
  '23-12-2026-16h30', '23-12-2026-20h00'
);
