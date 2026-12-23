import assert from 'node:assert/strict';
import test from 'node:test';
import { ReservationValidationError, validateReservationPayload } from '../lib/shared/reservation';

const key = '123e4567-e89b-42d3-a456-426614174000';

function payload(overrides: Record<string, unknown> = {}) {
  return {
    screeningId: '20-12-2026-19h30',
    seats: [{ seat: 'A1', type: 'full', halfConfirmed: false }],
    buyer: { name: 'Maria', phone: '14999999999', email: '' },
    dataNoticeAccepted: true,
    ...overrides,
  };
}

const recusa = (body: unknown, idempotencyKey = key) =>
  assert.throws(() => validateReservationPayload(body, idempotencyKey), ReservationValidationError);

test('payload válido é normalizado', () => {
  const result = validateReservationPayload(
    payload({ seats: [{ seat: ' a1 ', type: 'half', halfConfirmed: true }], buyer: { name: '  Maria  ', phone: '(14) 99999-9999', email: ' maria@example.com ' } }),
    key,
  );
  assert.equal(result.seats[0].seat, 'A1');
  assert.equal(result.seats[0].halfConfirmed, true);
  assert.equal(result.buyerName, 'Maria');
  assert.equal(result.buyerPhone, '14999999999');
  assert.equal(result.buyerEmail, 'maria@example.com');
  assert.equal(result.dataNoticeAccepted, true);
  assert.equal(result.idempotencyKey, key);
});

test('assentos duplicados são recusados (mesmo com caixa diferente)', () => {
  recusa(payload({ seats: [{ seat: 'A1', type: 'full' }, { seat: 'a1', type: 'full' }] }));
});

test('telefone inválido é recusado', () => {
  recusa(payload({ buyer: { name: 'Maria', phone: '123' } }));
  recusa(payload({ buyer: { name: 'Maria', phone: '1'.repeat(14) } }));
});

test('aviso de dados não aceito é recusado', () => {
  recusa(payload({ dataNoticeAccepted: false }));
  recusa(payload({ dataNoticeAccepted: 'sim' }));
});

test('meia-entrada sem confirmação é recusada', () => {
  recusa(payload({ seats: [{ seat: 'A1', type: 'half', halfConfirmed: false }] }));
});

test('e-mail inválido é recusado e vazio vira null', () => {
  recusa(payload({ buyer: { name: 'Maria', phone: '14999999999', email: 'sem-arroba' } }));
  const result = validateReservationPayload(payload(), key);
  assert.equal(result.buyerEmail, null);
});

test('chave de idempotência inválida é recusada', () => {
  recusa(payload(), 'nao-e-uuid');
  recusa(payload(), '');
});

test('sessão inválida é recusada', () => {
  recusa(payload({ screeningId: '20/12/2026' }));
});

test('nome curto e lista de assentos fora do intervalo são recusados', () => {
  recusa(payload({ buyer: { name: 'Ma', phone: '14999999999' } }));
  recusa(payload({ seats: [] }));
  recusa(payload({ seats: Array.from({ length: 11 }, (_, i) => ({ seat: 'A' + (i + 1), type: 'full' })) }));
});

test('assento e tipo de ingresso inválidos são recusados', () => {
  recusa(payload({ seats: [{ seat: '1A', type: 'full' }] }));
  recusa(payload({ seats: [{ seat: 'A1', type: 'vip' }] }));
});
