import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { summarizeScreeningAttendance } from '../lib/shared/attendance';

test('no-show/sessao: taxas derivam das contagens pagas (identidade pagos=retirados+no-show)', () => {
  const rates = summarizeScreeningAttendance({
    paidOrders: 2, paidTickets: 3, paidCheckedInOrders: 1, paidCheckedInTickets: 2, seatCapacity: 100,
  });
  assert.deepEqual(rates, {
    noShowOrders: 1, noShowTickets: 1,
    taxaNoShowPedidos: 0.5, taxaRetiradaPedidos: 0.5, ocupacaoSessao: 0.03,
  });
});

test('no-show/sessao: denominador zero e n/a (null), nunca 0%', () => {
  const rates = summarizeScreeningAttendance({
    paidOrders: 0, paidTickets: 0, paidCheckedInOrders: 0, paidCheckedInTickets: 0, seatCapacity: 0,
  });
  assert.equal(rates.taxaNoShowPedidos, null);
  assert.equal(rates.taxaRetiradaPedidos, null);
  assert.equal(rates.ocupacaoSessao, null);
  assert.equal(rates.noShowOrders, 0);
});

function attendanceSql(): string {
  const source = readFileSync(new URL('../lib/server/booking.ts', import.meta.url), 'utf8');
  const fn = source.indexOf('export async function getMatureScreeningAttendance');
  const start = source.indexOf('`', fn);
  const end = source.indexOf('`', start + 1);
  assert.ok(fn >= 0 && start >= 0 && end > start, 'SQL de getMatureScreeningAttendance nao encontrado');
  return source.slice(start + 1, end);
}

test('no-show/sessao: SQL real so inclui sessoes maduras e o recorte paid', async () => {
  const db = new PGlite();
  try {
    await db.exec(
      'CREATE TABLE cinema_screenings (id TEXT PRIMARY KEY, title TEXT, starts_at TIMESTAMPTZ, seat_capacity INT, sales_enabled BOOLEAN);' +
      "CREATE TABLE cinema_orders (id TEXT PRIMARY KEY, screening_id TEXT, status TEXT, total_cents INT, paid_at TIMESTAMPTZ, checked_in_at TIMESTAMPTZ, expires_at TIMESTAMPTZ, source TEXT DEFAULT 'web', is_test BOOLEAN DEFAULT FALSE);" +
      'CREATE TABLE cinema_order_items (order_id TEXT, screening_id TEXT, seat_code TEXT, ticket_type TEXT, price_cents INT);' +
      "INSERT INTO cinema_screenings VALUES ('s1','Filme',NOW() - INTERVAL '3 hours',100,TRUE),('s2','Filme',NOW() - INTERVAL '1 hour',80,TRUE),('s3','Filme',NOW() - INTERVAL '5 hours',50,TRUE);" +
      "INSERT INTO cinema_orders VALUES ('A','s1','paid',8000,NOW() - INTERVAL '2 hours',NOW() - INTERVAL '1 hour',NULL),('B','s1','paid',4000,NOW() - INTERVAL '2 hours',NULL,NULL),('C','s1','held',12000,NULL,NULL,NOW()),('D','s2','paid',4000,NOW() - INTERVAL '2 hours',NOW(),NULL);" +
      "INSERT INTO cinema_order_items VALUES ('A','s1','A1','full',4000),('A','s1','A2','full',4000),('B','s1','B1','full',4000),('C','s1','C1','full',4000),('C','s1','C2','full',4000),('C','s1','C3','full',4000),('D','s2','D1','full',4000);"
    );
    const result = await db.query<Record<string, string>>(attendanceSql(), [false]);
    assert.equal(result.rows.length, 2);
    const byId = new Map(result.rows.map((row) => [row.screening_id, row]));
    assert.equal(byId.has('s2'), false);
    const s1 = byId.get('s1');
    assert.ok(s1);
    assert.equal(Number(s1.paid_orders), 2);
    assert.equal(Number(s1.paid_tickets), 3);
    assert.equal(Number(s1.checked_orders), 1);
    assert.equal(Number(s1.checked_tickets), 2);
    assert.equal(Number(s1.no_show_orders), 1);
    assert.equal(Number(s1.no_show_tickets), 1);
    assert.equal(Number(s1.revenue_cents), 12000);
    const s3 = byId.get('s3');
    assert.ok(s3);
    assert.equal(Number(s3.paid_orders), 0);
    assert.equal(Number(s3.paid_tickets), 0);
    assert.equal(Number(s3.revenue_cents), 0);
  } finally { await db.close(); }
});
