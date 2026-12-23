import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canRequestHalfTickets,
  compareSeatCodes,
  formatPhone,
  halfTicketQuota,
  isValidSeatCode,
  normalizeSeat,
  sortSeatCodes,
} from '../lib/shared/rules';

test('assentos: aceita códigos válidos', () => {
  for (const code of ['A1', 'a1', 'B10', 'PCD-1', 'A-1', 'A_2']) {
    assert.equal(isValidSeatCode(code), true, code);
  }
});

test('assentos: recusa códigos inválidos', () => {
  for (const code of ['', '1A', 'A 1', 'A1234567890', 'Á1', null, undefined, 42]) {
    assert.equal(isValidSeatCode(code), false, String(code));
  }
});

test('assentos: normaliza para maiúsculas com trim', () => {
  assert.equal(normalizeSeat(' a1 '), 'A1');
  assert.equal(normalizeSeat('pcd-2'), 'PCD-2');
  assert.equal(normalizeSeat('1a'), null);
});

test('telefone: máscara progressiva', () => {
  assert.equal(formatPhone(''), '');
  assert.equal(formatPhone('14'), '14');
  assert.equal(formatPhone('1433'), '(14) 33');
  assert.equal(formatPhone('1433441563'), '(14) 3344-1563');
  assert.equal(formatPhone('14999999999'), '(14) 99999-9999');
});

test('telefone: ignora não dígitos e corta excedente', () => {
  assert.equal(formatPhone('(14) 99999-9999'), '(14) 99999-9999');
  assert.equal(formatPhone('abc14def99999xyz99999'), '(14) 99999-9999');
});

test('cota de meia-entrada: 40% arredondado para baixo', () => {
  assert.equal(halfTicketQuota(0), 0);
  assert.equal(halfTicketQuota(10), 4);
  assert.equal(halfTicketQuota(62), 24);
  assert.equal(halfTicketQuota(100), 40);
  assert.equal(halfTicketQuota(-5), 0);
});

test('cota de meia-entrada: respeita o que já foi usado', () => {
  assert.equal(canRequestHalfTickets(10, 0, 4), true);
  assert.equal(canRequestHalfTickets(10, 1, 3), true);
  assert.equal(canRequestHalfTickets(10, 1, 4), false);
  assert.equal(canRequestHalfTickets(10, 4, 1), false);
});


test('assentos: ordenação natural (A2 antes de A10)', () => {
  assert.ok(compareSeatCodes('A2', 'A10') < 0);
  assert.ok(compareSeatCodes('A1', 'B1') < 0);
  assert.ok(compareSeatCodes('A1', 'A1') === 0);
});

test('assentos: sortSeatCodes ordena sem mutar a lista original', () => {
  const original = [{ seat: 'A10' }, { seat: 'A2' }, { seat: 'B1' }, { seat: 'A1' }];
  const ordered = sortSeatCodes(original);
  assert.deepEqual(ordered.map((item) => item.seat), ['A1', 'A2', 'A10', 'B1']);
  assert.deepEqual(original.map((item) => item.seat), ['A10', 'A2', 'B1', 'A1']);
});
