import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {deriveOrderSource} from '../lib/shared/order-source';

test('P1-9 B1: derivacao server-side web/e2e/seed/import com default seguro', () => {
  assert.deepEqual(deriveOrderSource(undefined, undefined), {source: 'web', isTest: false});
  assert.deepEqual(deriveOrderSource('e2e', undefined), {source: 'e2e', isTest: true});
  assert.deepEqual(deriveOrderSource('seed', undefined), {source: 'seed', isTest: true});
  assert.deepEqual(deriveOrderSource('import', '1'), {source: 'import', isTest: true});
  assert.deepEqual(deriveOrderSource('import', undefined), {source: 'import', isTest: false});
  assert.deepEqual(deriveOrderSource('web', '1'), {source: 'web', isTest: true});
  assert.deepEqual(deriveOrderSource('origem-forjada', undefined), {source: 'web', isTest: false});
  assert.deepEqual(deriveOrderSource('unknown', '0'), {source: 'unknown', isTest: false});
});

function bookingSql(fnName: string): string {
  const source = readFileSync(new URL('../lib/server/booking.ts', import.meta.url), 'utf8');
  const fn = source.indexOf(fnName);
  const start = source.indexOf('`', fn);
  const end = source.indexOf('`', start + 1);
  assert.ok(fn >= 0 && start >= 0 && end > start, 'SQL de ' + fnName + ' nao encontrado');
  return source.slice(start + 1, end);
}

async function fixtureDb() {
  const db = new PGlite();
  await db.exec(
    'CREATE TABLE cinema_screenings (id TEXT PRIMARY KEY, title TEXT, starts_at TIMESTAMPTZ, seat_capacity INT, sales_enabled BOOLEAN);' +
    'CREATE TABLE cinema_orders (id TEXT PRIMARY KEY, screening_id TEXT, status TEXT, total_cents INT, paid_at TIMESTAMPTZ, checked_in_at TIMESTAMPTZ, expires_at TIMESTAMPTZ);' +
    'CREATE TABLE cinema_order_items (order_id TEXT, screening_id TEXT, seat_code TEXT, ticket_type TEXT, price_cents INT);' +
    "INSERT INTO cinema_screenings VALUES ('s1','Filme',NOW() - INTERVAL '3 hours',100,TRUE);" +
    "INSERT INTO cinema_orders VALUES ('L','s1','paid',4000,'2026-12-23T10:00:00-03:00',NULL,NULL);" +
    "INSERT INTO cinema_order_items VALUES ('L','s1','L1','full',4000);"
  );
  await db.exec(readFileSync(new URL('../database/migrations/0012_order_source_is_test.sql', import.meta.url), 'utf8'));
  await db.query(
    "INSERT INTO cinema_orders (id, screening_id, status, total_cents, paid_at, checked_in_at, expires_at, source, is_test) VALUES ('W','s1','paid',8000,'2026-12-23T10:00:00-03:00','2026-12-23T12:00:00-03:00',NULL,'web',FALSE),('E','s1','paid',12000,'2026-12-23T10:00:00-03:00',NULL,NULL,'e2e',TRUE)",
  );
  await db.query(
    "INSERT INTO cinema_order_items VALUES ('W','s1','W1','full',4000),('W','s1','W2','full',4000),('E','s1','E1','full',4000),('E','s1','E2','full',4000),('E','s1','E3','full',4000)",
  );
  return db;
}

test('P1-9 CA-1: migration aditiva faz backfill unknown/false sem perder linhas', async () => {
  const db = await fixtureDb();
  try {
    const legacy = await db.query<{source: string; is_test: boolean}>('SELECT source, is_test FROM cinema_orders WHERE id = $1', ['L']);
    assert.equal(legacy.rows[0].source, 'unknown');
    assert.equal(legacy.rows[0].is_test, false);
    const total = await db.query<{n: string}>('SELECT COUNT(*) AS n FROM cinema_orders');
    assert.equal(Number(total.rows[0].n), 3);
  } finally { await db.close(); }
});

test('P1-9 B2/CA-4: serie diaria exclui teste por padrao e inclui com parametro de auditoria', async () => {
  const db = await fixtureDb();
  try {
    const seriesSql = bookingSql('export async function getReportSeries');
    const start = '2026-12-23T00:00:00-03:00';
    const off = await db.query<Record<string, string>>(seriesSql, [start, 1, false]);
    assert.equal(Number(off.rows[0].paid_count), 2);
    assert.equal(Number(off.rows[0].paid_tickets_count), 3);
    assert.equal(Number(off.rows[0].checked_orders_count), 1);
    assert.equal(Number(off.rows[0].checked_tickets_count), 2);
    const on = await db.query<Record<string, string>>(seriesSql, [start, 1, true]);
    assert.equal(Number(on.rows[0].paid_count), 3);
    assert.equal(Number(on.rows[0].paid_tickets_count), 6);
    const dailySql = bookingSql('export async function getDailyReport');
    const dailyOff = await db.query<Record<string, string>>(dailySql, [start, 1, false]);
    assert.equal(Number(dailyOff.rows[0].paid_count), 2);
    assert.equal(Number(dailyOff.rows[0].revenue_cents), 12000);
    const summarySql = bookingSql('export async function getAdminSummary');
    const summaryOff = await db.query<Record<string, string>>(summarySql, ['all', false]);
    assert.equal(Number(summaryOff.rows[0].paid_orders), 2);
    assert.equal(Number(summaryOff.rows[0].paid_tickets), 3);
    const summaryOn = await db.query<Record<string, string>>(summarySql, ['all', true]);
    assert.equal(Number(summaryOn.rows[0].paid_orders), 3);
    assert.equal(Number(summaryOn.rows[0].paid_tickets), 6);
  } finally { await db.close(); }
});

test('P1-9 CA-3 estrutura: createReservation deriva origem do env do servidor, nunca do payload', () => {
  const source = readFileSync(new URL('../lib/server/booking.ts', import.meta.url), 'utf8');
  const slice = source.slice(source.indexOf('export async function createReservation'));
  assert.ok(slice.includes('deriveOrderSource(process.env.MEQE_ORDER_SOURCE, process.env.MEQE_IS_TEST)'));
  assert.ok(slice.includes('orderOrigin.source, orderOrigin.isTest'));
});
