import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KPI_PERIODS, normalizeKpiPeriod } from '../lib/shared/kpi';

test('período: normaliza valores conhecidos e desconhecidos', () => {
  assert.equal(normalizeKpiPeriod('today'), 'today');
  assert.equal(normalizeKpiPeriod('week'), 'week');
  assert.equal(normalizeKpiPeriod('all'), 'all');
  assert.equal(normalizeKpiPeriod('xyz'), 'all');
  assert.equal(normalizeKpiPeriod(null), 'all');
  assert.equal(normalizeKpiPeriod(7), 'all');
});

test('período: opções da tela cobrem os três períodos', () => {
  assert.deepEqual(KPI_PERIODS.map((option) => option.value), ['today', 'week', 'all']);
});
