CREATE TABLE IF NOT EXISTS cinema_screenings (
  id TEXT PRIMARY KEY CHECK (id ~ '^[0-9]{2}-[0-9]{2}-[0-9]{4}-[0-9]{2}h[0-9]{2}$'),
  title TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  seat_capacity SMALLINT NOT NULL DEFAULT 60 CHECK (seat_capacity BETWEEN 1 AND 600),
  sales_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cinema_orders (
  id UUID PRIMARY KEY,
  idempotency_key UUID NOT NULL,
  request_hash CHAR(64) NOT NULL,
  screening_id TEXT NOT NULL REFERENCES cinema_screenings(id),
  buyer_name VARCHAR(120) NOT NULL,
  buyer_phone VARCHAR(13) NOT NULL,
  buyer_email VARCHAR(254),
  data_notice_accepted_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('held', 'paid', 'expired', 'cancelled')),
  payment_method TEXT NOT NULL CHECK (payment_method = 'counter'),
  total_cents INTEGER NOT NULL CHECK (total_cents > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  paid_at TIMESTAMPTZ,
  UNIQUE (screening_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS cinema_orders_screening_status_idx
  ON cinema_orders (screening_id, status, expires_at);

CREATE INDEX IF NOT EXISTS cinema_orders_expiry_idx
  ON cinema_orders (expires_at) WHERE status = 'held';

CREATE TABLE IF NOT EXISTS cinema_seats (
  screening_id TEXT NOT NULL REFERENCES cinema_screenings(id),
  seat_code TEXT NOT NULL CHECK (seat_code ~ '^[A-Z][A-Z0-9_-]{0,9}$'),
  state TEXT NOT NULL DEFAULT 'available' CHECK (state IN ('available', 'held', 'sold')),
  reservation_order_id UUID REFERENCES cinema_orders(id),
  ticket_type TEXT CHECK (ticket_type IN ('full', 'half')),
  price_cents INTEGER CHECK (price_cents IN (2000, 4000)),
  half_confirmed_at TIMESTAMPTZ,
  hold_expires_at TIMESTAMPTZ,
  PRIMARY KEY (screening_id, seat_code),
  CHECK (
    (state = 'available' AND reservation_order_id IS NULL AND ticket_type IS NULL AND price_cents IS NULL AND half_confirmed_at IS NULL AND hold_expires_at IS NULL)
    OR (state = 'held' AND reservation_order_id IS NOT NULL AND ticket_type IS NOT NULL AND price_cents IS NOT NULL AND hold_expires_at IS NOT NULL)
    OR (state = 'sold' AND reservation_order_id IS NOT NULL AND ticket_type IS NOT NULL AND price_cents IS NOT NULL AND hold_expires_at IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS cinema_seats_expiry_idx
  ON cinema_seats (hold_expires_at) WHERE state = 'held';

CREATE TABLE IF NOT EXISTS cinema_order_items (
  order_id UUID NOT NULL REFERENCES cinema_orders(id),
  screening_id TEXT NOT NULL,
  seat_code TEXT NOT NULL,
  ticket_type TEXT NOT NULL CHECK (ticket_type IN ('full', 'half')),
  price_cents INTEGER NOT NULL CHECK (price_cents IN (2000, 4000)),
  half_confirmed_at TIMESTAMPTZ,
  PRIMARY KEY (order_id, seat_code),
  FOREIGN KEY (screening_id, seat_code) REFERENCES cinema_seats(screening_id, seat_code)
);

CREATE TABLE IF NOT EXISTS cinema_reservation_rate_limits (
  ip_hash CHAR(64) NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  request_count SMALLINT NOT NULL DEFAULT 0,
  seat_count SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, window_start)
);

CREATE INDEX IF NOT EXISTS cinema_rate_limits_window_idx
  ON cinema_reservation_rate_limits (window_start);

CREATE TABLE IF NOT EXISTS cinema_admin_login_rate_limits (
  ip_hash CHAR(64) NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  attempt_count SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, window_start)
);

CREATE INDEX IF NOT EXISTS cinema_admin_rate_limits_window_idx
  ON cinema_admin_login_rate_limits (window_start);
