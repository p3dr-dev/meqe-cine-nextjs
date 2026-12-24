import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import {
  growthEventIsTest,
  normalizeGrowthPath,
  validateGrowthEvent,
} from '../lib/shared/growth-events';

const SID = '04-02-2027-22h11';

test('GT-BE-01/CA-1: evento valido e reconstruido so com props da allowlist', () => {
  const event = validateGrowthEvent({
    name: 'screening_click',
    path: '/',
    props: { screening_id: SID, available_seats: 8 },
  });
  assert.deepEqual(event && { ...event, props: { ...event.props } }, {
    name: 'screening_click', path: '/', props: { screening_id: SID, available_seats: 8 },
  });
});

test('GT-BE-01/RF-2: PII conhecida e descartada, nunca gravada nem mantida no evento', () => {
  const event = validateGrowthEvent({
    name: 'reservation_created',
    path: '/reserva/123e4567-e89b-42d3-a456-426614174000',
    props: {
      screening_id: SID, total_cents: 4000,
      email: 'maria@example.com', nome: 'Maria', telefone: '14999999999',
      ip: '10.0.0.1', order_id: '123e4567-e89b-42d3-a456-426614174000', seat: 'A1', user_agent: 'Mozilla/5.0',
    },
  });
  assert.deepEqual({ ...event?.props }, { screening_id: SID, total_cents: 4000 });
  assert.equal(event?.path, '/reserva/:id');
});

test('GT-BE-01/CA-1: nome desconhecido, corpo nao-objeto e props nao-objeto descartam o evento', () => {
  assert.equal(validateGrowthEvent({ name: 'pixel_custom', props: {} }), null);
  assert.equal(validateGrowthEvent({ props: {} }), null);
  assert.equal(validateGrowthEvent('screening_click'), null);
  assert.equal(validateGrowthEvent(null), null);
  assert.equal(validateGrowthEvent([{ name: 'page_view' }]), null);
  assert.equal(validateGrowthEvent({ name: 'page_view', props: [] }), null);
  assert.equal(validateGrowthEvent({ name: 'page_view', props: 'x' }), null);
});

test('GT-BE-01: prop conhecida invalida e descartada sem perder o evento', () => {
  const event = validateGrowthEvent({
    name: 'tickets_continue',
    props: { screening_id: SID, seat_count: 2, half_count: -1, total_cents: 40001 },
  });
  assert.deepEqual({ ...event?.props }, { screening_id: SID, seat_count: 2 });
  const wrongTypes = validateGrowthEvent({
    name: 'screening_click',
    props: { screening_id: 'sessao-qualsequer', available_seats: '8' },
  });
  assert.deepEqual({ ...wrongTypes?.props }, {});
  const nested = validateGrowthEvent({
    name: 'seat_select',
    props: { screening_id: { id: SID }, seat_count: 3 },
  });
  assert.deepEqual({ ...nested?.props }, { seat_count: 3 });
});

test('GT-BE-01: enums de referrer_group, error_code e status so aceitam a allowlist', () => {
  assert.deepEqual(
    { ...validateGrowthEvent({ name: 'page_view', props: { referrer_group: 'organic' } })?.props },
    { referrer_group: 'organic' },
  );
  assert.deepEqual(
    { ...validateGrowthEvent({ name: 'page_view', props: { referrer_group: 'https://www.google.com/busca' } })?.props },
    {},
  );
  assert.deepEqual(
    { ...validateGrowthEvent({ name: 'reservation_error', props: { screening_id: SID, error_code: 'SEATS_UNAVAILABLE' } })?.props },
    { screening_id: SID, error_code: 'SEATS_UNAVAILABLE' },
  );
  assert.deepEqual(
    { ...validateGrowthEvent({ name: 'reservation_error', props: { error_code: 'TOKEN_ROUBADO' } })?.props },
    {},
  );
  assert.deepEqual(
    { ...validateGrowthEvent({ name: 'reservation_view', props: { status: 'paid' } })?.props },
    { status: 'paid' },
  );
  assert.deepEqual({ ...validateGrowthEvent({ name: 'pwa_install', props: { qualquer: 1 } })?.props }, {});
});

test('GT-BE-01: path vira template fixo; id real, query string e admin nunca sao gravados', () => {
  assert.equal(normalizeGrowthPath('/'), '/');
  assert.equal(normalizeGrowthPath('/privacidade'), '/privacidade');
  assert.equal(normalizeGrowthPath('/sessao/' + SID + '/assentos'), '/sessao/:id/assentos');
  assert.equal(normalizeGrowthPath('/sessao/' + SID + '/ingressos'), '/sessao/:id/ingressos');
  assert.equal(normalizeGrowthPath('/sessao/' + SID + '/checkout?email=a@b.c'), '/sessao/:id/checkout');
  assert.equal(normalizeGrowthPath('/reserva/123e4567-e89b-42d3-a456-426614174000'), '/reserva/:id');
  assert.equal(normalizeGrowthPath('/admin'), 'other');
  assert.equal(normalizeGrowthPath('/rota-desconhecida'), 'other');
  assert.equal(normalizeGrowthPath(42), 'other');
  assert.equal(normalizeGrowthPath(undefined), 'other');
});

test('GT-BE-01/GT-SEC-01#4: is_test e derivado no servidor, nunca do cliente', () => {
  assert.equal(growthEventIsTest('production', undefined), false);
  assert.equal(growthEventIsTest('development', undefined), true);
  assert.equal(growthEventIsTest(undefined, undefined), true);
  assert.equal(growthEventIsTest('production', '1'), true);
  assert.equal(growthEventIsTest('production', '0'), false);
});

test('GT-BE-01 fix probe: nomes __proto__/constructor/toString/prototype sao rejeitados', () => {
  for (const name of ['__proto__', 'constructor', 'toString', 'prototype', 'hasOwnProperty', 'valueOf']) {
    assert.equal(validateGrowthEvent({ name, path: '/', props: {} }), null, name);
  }
});

test('GT-BE-01 fix probe: props com chave perigosa rejeitam o evento e nao poluem o prototipo', () => {
  const payloads = [
    '{"name":"page_view","props":{"__proto__":{"polluted":1}}}',
    '{"name":"page_view","props":{"constructor":{"polluted":1}}}',
    '{"name":"page_view","props":{"toString":1}}',
    '{"name":"page_view","props":{"prototype":1}}',
  ];
  for (const payload of payloads) {
    assert.equal(validateGrowthEvent(JSON.parse(payload) as unknown), null, payload);
  }
  assert.equal(({} as Record<string, unknown>)['polluted'], undefined);
  assert.equal((Object.prototype as Record<string, unknown>)['polluted'], undefined);
});

test('GT-BE-01 fix R1b: props planas montadas pelas constantes da allowlist (sem chave crua do cliente)', () => {
  const event = validateGrowthEvent({
    name: 'screening_click', props: { screening_id: SID, available_seats: 8, email: 'x@y.z' },
  });
  assert.ok(event);
  assert.equal(Object.getPrototypeOf(event.props), Object.prototype);
  assert.deepEqual(event.props, { screening_id: SID, available_seats: 8 });
  assert.equal(JSON.stringify(event.props), '{"screening_id":"' + SID + '","available_seats":8}');
});

function growthSql(constName: string): string {
  const source = readFileSync(new URL('../lib/server/growth-events.ts', import.meta.url), 'utf8');
  const marker = source.indexOf(constName);
  const start = source.indexOf('`', marker);
  const end = source.indexOf('`', start + 1);
  assert.ok(marker >= 0 && start >= 0 && end > start, 'SQL ' + constName + ' nao encontrado');
  return source.slice(start + 1, end);
}

test('GT-BE-01/CA-5: migration 0010 aplicada e retencao >90d roda na insercao', async () => {
  const db = new PGlite();
  try {
    const migration = readFileSync(new URL('../database/migrations/0010_growth_events.sql', import.meta.url), 'utf8');
    await db.exec(migration);
    await db.query(
      "INSERT INTO cinema_growth_events (name, path, props, is_test, created_at) " +
      "VALUES ('page_view', 'other', '{}'::jsonb, FALSE, NOW() - INTERVAL '91 days')",
    );
    const event = validateGrowthEvent({
      name: 'screening_click', path: '/sessao/' + SID + '/assentos',
      props: { screening_id: SID, available_seats: 8, email: 'x@y.z' },
    });
    assert.ok(event);
    await db.query(growthSql('INSERT_GROWTH_EVENT_SQL'), [
      event.name, event.path, JSON.stringify(event.props), growthEventIsTest('production', undefined),
    ]);
    await db.query(growthSql('DELETE_OLD_GROWTH_EVENTS_SQL'));
    const rows = await db.query<{ name: string; path: string; is_test: boolean; sid: string; seats: number }>(
      "SELECT name, path, is_test, props->>'screening_id' AS sid, (props->>'available_seats')::int AS seats " +
      'FROM cinema_growth_events',
    );
    assert.equal(rows.rows.length, 1);
    assert.equal(rows.rows[0].name, 'screening_click');
    assert.equal(rows.rows[0].path, '/sessao/:id/assentos');
    assert.equal(rows.rows[0].sid, SID);
    assert.equal(Number(rows.rows[0].seats), 8);
    assert.equal(rows.rows[0].is_test, false);
  } finally { await db.close(); }
});
test('EV-RL burst: 70 validos na mesma janela gravam exatamente 60 (excedente rollback sem incrementar)', async () => {
  const db = new PGlite();
  try {
    const migration = readFileSync(new URL('../database/migrations/0010_growth_events.sql', import.meta.url), 'utf8');
    await db.exec(migration);
    const quotaSql = growthSql('CONSUME_GROWTH_EVENT_QUOTA_SQL');
    const insertSql = growthSql('INSERT_GROWTH_EVENT_SQL');
    const deleteOldSql = growthSql('DELETE_OLD_GROWTH_EVENTS_SQL');
    const event = validateGrowthEvent({ name: 'page_view', path: '/', props: { referrer_group: 'direct' } });
    assert.ok(event);
    const windowStart = '2026-12-24T12:00:00.000Z';
    let accepted = 0;
    for (let i = 0; i < 70; i++) {
      try {
        await db.transaction(async (tx) => {
          const quota = await tx.query<{ event_count: number }>(quotaSql, ['hash-burst-ev-rl', windowStart]);
          if (Number(quota.rows[0].event_count) > 60) throw new Error('quota excedida');
          await tx.query(insertSql, [event.name, event.path, JSON.stringify(event.props), false]);
          await tx.query(deleteOldSql);
        });
        accepted++;
      } catch {
        // Excedente: rollback total - nem incremento nem evento persistem.
      }
    }
    assert.equal(accepted, 60);
    const events = await db.query<{ n: string }>('SELECT COUNT(*) AS n FROM cinema_growth_events');
    assert.equal(Number(events.rows[0].n), 60);
    const bucket = await db.query<{ event_count: number }>(
      'SELECT event_count FROM cinema_growth_event_rate_limits WHERE ip_hash = $1', ['hash-burst-ev-rl'],
    );
    assert.equal(Number(bucket.rows[0].event_count), 60);
  } finally { await db.close(); }
});

