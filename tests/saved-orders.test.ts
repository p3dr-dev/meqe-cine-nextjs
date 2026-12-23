import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_SAVED_ORDERS,
  SAVED_ORDERS_KEY,
  clearSavedOrders,
  forgetOrder,
  mergeSavedOrders,
  readSavedOrders,
  type SavedOrderSummary,
  rememberOrder,
} from '../lib/shared/saved-orders';

function memoryStorage(initial?: Record<string, string>) {
  const data = new Map(Object.entries(initial ?? {}));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  };
}

test('lê lista vazia quando não há nada salvo', () => {
  assert.deepEqual(readSavedOrders(memoryStorage()), []);
});

test('ignora JSON inválido e itens que não são string', () => {
  assert.deepEqual(readSavedOrders(memoryStorage({ [SAVED_ORDERS_KEY]: '{quebrado' })), []);
  assert.deepEqual(readSavedOrders(memoryStorage({ [SAVED_ORDERS_KEY]: '["a", 1, null, "b"]' })), ['a', 'b']);
});

test('rememberOrder coloca no topo sem duplicar', () => {
  const storage = memoryStorage({ [SAVED_ORDERS_KEY]: '["a","b"]' });
  assert.deepEqual(rememberOrder(storage, 'b'), ['b', 'a']);
  assert.deepEqual(rememberOrder(storage, 'c'), ['c', 'b', 'a']);
});

test('rememberOrder limita a lista', () => {
  const storage = memoryStorage();
  for (let i = 0; i < MAX_SAVED_ORDERS + 5; i += 1) rememberOrder(storage, 'id-' + i);
  const saved = readSavedOrders(storage);
  assert.equal(saved.length, MAX_SAVED_ORDERS);
  assert.equal(saved[0], 'id-' + (MAX_SAVED_ORDERS + 4));
});

test('forgetOrder remove apenas o item indicado', () => {
  const storage = memoryStorage({ [SAVED_ORDERS_KEY]: '["a","b","c"]' });
  assert.deepEqual(forgetOrder(storage, 'b'), ['a', 'c']);
});

test('mergeSavedOrders mantém as reservas que não foram encontradas', () => {
    const ids = ['a', 'b', 'c'];
    const results: PromiseSettledResult<SavedOrderSummary>[] = [
      { status: 'fulfilled', value: { id: 'a', title: 'Filme', status: 'held', totalCents: 4000, startsAt: '2026-12-20T22:30:00.000Z' } },
      { status: 'rejected', reason: new Error('missing') },
      { status: 'fulfilled', value: { id: 'c', title: 'Outro', status: 'paid', totalCents: 2000, startsAt: '2026-12-21T22:30:00.000Z' } },
    ];
    const entries = mergeSavedOrders(ids, results);
    assert.deepEqual(entries.map((entry) => entry.id), ['a', 'b', 'c']);
    assert.equal(entries[0].order?.title, 'Filme');
    assert.equal(entries[1].order, null);
    assert.equal(entries[2].order?.status, 'paid');
  });

test('mergeSavedOrders com lista vazia devolve lista vazia', () => {
    assert.deepEqual(mergeSavedOrders([], []), []);
  });

test('clearSavedOrders apaga a lista inteira', () => {
  const storage = memoryStorage({ [SAVED_ORDERS_KEY]: '["a","b"]' });
  clearSavedOrders(storage);
  assert.deepEqual(readSavedOrders(storage), []);
  assert.equal(storage.getItem(SAVED_ORDERS_KEY), null);
});
