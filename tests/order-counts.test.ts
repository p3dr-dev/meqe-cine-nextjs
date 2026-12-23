import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarizeOrderCounts } from '../lib/shared/order-counts';

test('contagens: soma aguardando e pagos', () => {
  assert.deepEqual(
    summarizeOrderCounts([{ status: 'held', count: '3' }, { status: 'paid', count: 5 }]),
    { all: 8, held: 3, paid: 5 },
  );
});

test('contagens: ignora outros status e valores inválidos', () => {
  assert.deepEqual(
    summarizeOrderCounts([
      { status: 'expired', count: 4 },
      { status: 'cancelled', count: 2 },
      { status: 'paid', count: 'x' },
      { status: 'held', count: -1 },
    ]),
    { all: 0, held: 0, paid: 0 },
  );
});

test('contagens: lista vazia zera tudo', () => {
  assert.deepEqual(summarizeOrderCounts([]), { all: 0, held: 0, paid: 0 });
});
