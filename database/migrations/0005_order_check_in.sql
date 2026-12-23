-- Check-in na portaria: registra quando o ingresso pago foi retirado.
ALTER TABLE cinema_orders ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ;
