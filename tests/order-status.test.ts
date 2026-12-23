import assert from 'node:assert/strict';
import test from 'node:test';
import { ORDER_STATUS_LABELS, ORDER_STATUS_OPTIONS, statusCounts } from '../lib/shared/order-status';

const pedidos = [
  { id: '1', status: 'held' },
  { id: '2', status: 'paid' },
  { id: '3', status: 'expired' },
  { id: '4', status: 'cancelled' },
  { id: '5', status: 'paid' },
];

test('conta pedidos por status', () => {
  assert.deepEqual(statusCounts(pedidos), { held: 1, paid: 2, expired: 1, cancelled: 1 });
  assert.deepEqual(statusCounts([]), {});
});

test('rótulos e opções cobrem os quatro status', () => {
  for (const status of ['held', 'paid', 'expired', 'cancelled']) {
    assert.equal(typeof ORDER_STATUS_LABELS[status], 'string');
    assert.ok(ORDER_STATUS_OPTIONS.some((option) => option.value === status));
  }
  assert.equal(ORDER_STATUS_OPTIONS[0].value, 'all');
});
