import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

// Executa o SQL real de getAdminSummary (extraido de booking.ts) em PGlite em memoria:
// pedidos contam cinema_orders; ingressos contam cinema_order_items, na janela do periodo.
const bookingSource = readFileSync(new URL('../lib/server/booking.ts', import.meta.url), 'utf8');
function summarySql(): string {
  const fn = bookingSource.indexOf('export async function getAdminSummary');
  const start = bookingSource.indexOf('`', fn);
  const end = bookingSource.indexOf('`', start + 1);
  assert.ok(fn >= 0 && start >= 0 && end > start, 'SQL de getAdminSummary nao encontrado');
  return bookingSource.slice(start + 1, end);
}

async function fixtureDb() {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE cinema_screenings (id TEXT PRIMARY KEY, title TEXT, starts_at TIMESTAMPTZ, seat_capacity INT, sales_enabled BOOLEAN);
    CREATE TABLE cinema_orders (id TEXT PRIMARY KEY, screening_id TEXT, status TEXT, total_cents INT, paid_at TIMESTAMPTZ, checked_in_at TIMESTAMPTZ, expires_at TIMESTAMPTZ, source TEXT DEFAULT 'web', is_test BOOLEAN DEFAULT FALSE);
    CREATE TABLE cinema_order_items (order_id TEXT, screening_id TEXT, seat_code TEXT, ticket_type TEXT, price_cents INT);
    INSERT INTO cinema_screenings VALUES ('s1', 'Filme', NOW() + INTERVAL '1 day', 100, TRUE);
    INSERT INTO cinema_orders VALUES
      ('A', 's1', 'paid', 8000, NOW(), NOW(), NULL),
      ('B', 's1', 'paid', 4000, NOW(), NULL, NULL),
      ('C', 's1', 'paid', 12000, NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days', NULL),
      ('D', 's1', 'held', 8000, NULL, NULL, NOW() + INTERVAL '1 hour');
    INSERT INTO cinema_order_items VALUES
      ('A', 's1', 'A1', 'full', 4000), ('A', 's1', 'A2', 'full', 4000),
      ('B', 's1', 'B1', 'full', 4000),
      ('C', 's1', 'C1', 'full', 4000), ('C', 's1', 'C2', 'full', 4000), ('C', 's1', 'C3', 'full', 4000),
      ('D', 's1', 'D1', 'full', 4000), ('D', 's1', 'D2', 'full', 4000);
  `);
  return db;
}

test('B3: resumo all separa pedidos de ingressos pagos e retirados', async () => {
  const db = await fixtureDb();
  try {
    const result = await db.query<Record<string, string>>(summarySql(), ['all', false]);
    const row = result.rows[0];
    assert.equal(Number(row.paid_orders), 3);
    assert.equal(Number(row.paid_tickets), 6);
    assert.equal(Number(row.checked_in_orders), 2);
    assert.equal(Number(row.checked_in_tickets), 5);
  } finally { await db.close(); }
});

test('B3: resumo today aplica a mesma janela a pedidos e ingressos retirados', async () => {
  const db = await fixtureDb();
  try {
    const result = await db.query<Record<string, string>>(summarySql(), ['today', false]);
    const row = result.rows[0];
    assert.equal(Number(row.paid_orders), 2);
    assert.equal(Number(row.paid_tickets), 3);
    assert.equal(Number(row.checked_in_orders), 1);
    assert.equal(Number(row.checked_in_tickets), 2);
  } finally { await db.close(); }
});
