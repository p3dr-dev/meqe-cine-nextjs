-- G-01 first-party: funil anonimo sem PII (GT-SEC-01 condicoes 4-6).
-- Evento reconstruido no servidor: name/path/props ja validados; is_test derivado do ambiente no servidor.
-- Sem FK e sem coluna de identidade: nenhuma ligacao com pedidos ou contas.
CREATE TABLE IF NOT EXISTS cinema_growth_events (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT 'other',
  props JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_test BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS cinema_growth_events_created_idx
  ON cinema_growth_events (created_at);
CREATE INDEX IF NOT EXISTS cinema_growth_events_name_created_idx
  ON cinema_growth_events (name, created_at);

CREATE TABLE IF NOT EXISTS cinema_growth_event_rate_limits (
  ip_hash TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  event_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, window_start)
);
