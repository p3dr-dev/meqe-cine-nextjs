import assert from 'node:assert/strict';
import test from 'node:test';
import { REPORT_CSV_HEADER, reportSeriesToCsv, type CsvReportDay } from '../lib/shared/csv';
import { buildHealthPayload, healthHttpStatus } from '../lib/shared/health';

function dia(overrides: Partial<CsvReportDay> = {}): CsvReportDay {
  return {
    date: '2026-12-23',
    revenueCents: 3_440_000,
    paidOrders: 431,
    paidTickets: 861,
    checkedInOrders: 375,
    checkedInTickets: 750,
    ...overrides,
  };
}

test('P0-3: cabecalho do CSV tem as 6 colunas canonicas na ordem da spec', () => {
  assert.deepEqual([...REPORT_CSV_HEADER], [
    'data', 'receita_centavos', 'pedidos_pagos', 'ingressos_pagos', 'pedidos_retirados', 'ingressos_retirados',
  ]);
});

test('P0-3/CA-2: linha separa pedidos de ingressos pagos e retirados (431/861 e 375/750)', () => {
  const csv = reportSeriesToCsv([dia()]);
  assert.equal(csv.charAt(0), '\uFEFF');
  const lines = csv.slice(1).split('\r\n');
  assert.equal(lines[0], REPORT_CSV_HEADER.join(';'));
  assert.equal(lines[1], '2026-12-23;3440000;431;861;375;750');
});

test('P0-3/CA-8: pedido de 1 assento mostra 1 pedido = 1 ingresso', () => {
  const lines = reportSeriesToCsv([
    dia({ revenueCents: 4000, paidOrders: 1, paidTickets: 1, checkedInOrders: 1, checkedInTickets: 1 }),
  ]).slice(1).split('\r\n');
  assert.equal(lines[1], '2026-12-23;4000;1;1;1;1');
});

test('P0-3: serie vazia gera so o cabecalho; varios dias preservam a ordem', () => {
  assert.equal(reportSeriesToCsv([]), '\uFEFF' + REPORT_CSV_HEADER.join(';'));
  const lines = reportSeriesToCsv([
    dia({ date: '2026-12-22' }),
    dia({ date: '2026-12-23', paidOrders: 0, paidTickets: 0, checkedInOrders: 0, checkedInTickets: 0 }),
  ]).slice(1).split('\r\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[1].startsWith('2026-12-22;'));
  assert.equal(lines[2], '2026-12-23;3440000;0;0;0;0');
});

test('health/Contrato A: banco ok -> 200 {status ok, db ok, time ISO}', () => {
  const now = new Date('2026-12-24T12:00:00.000Z');
  assert.deepEqual(buildHealthPayload(true, now), {
    status: 'ok', db: 'ok', time: '2026-12-24T12:00:00.000Z',
  });
  assert.equal(healthHttpStatus(true), 200);
});

test('health/Contrato A: banco down -> 503 degraded, sem nenhum campo interno extra', () => {
  const now = new Date('2026-12-24T12:00:00.000Z');
  const payload = buildHealthPayload(false, now);
  assert.deepEqual(payload, { status: 'degraded', db: 'down', time: '2026-12-24T12:00:00.000Z' });
  assert.equal(healthHttpStatus(false), 503);
  assert.deepEqual(Object.keys(payload).sort(), ['db', 'status', 'time']);
});
