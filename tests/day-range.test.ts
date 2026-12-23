import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spDayStart, spNextDayStart } from '../lib/shared/day-range';

test('dia: início e fim exclusivo no fuso de São Paulo', () => {
  assert.equal(spDayStart('2026-12-20'), '2026-12-20T00:00:00-03:00');
  assert.equal(spNextDayStart('2026-12-20'), '2026-12-21T00:00:00-03:00');
  assert.equal(spNextDayStart('2026-12-31'), '2027-01-01T00:00:00-03:00');
});

test('dia: datas inválidas devolvem null', () => {
  assert.equal(spDayStart('2026-02-30'), null);
  assert.equal(spDayStart('2026-13-01'), null);
  assert.equal(spNextDayStart('20/12/2026'), null);
  assert.equal(spNextDayStart(''), null);
});
