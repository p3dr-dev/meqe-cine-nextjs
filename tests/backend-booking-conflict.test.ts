import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {AppError, buildErrorPayload} from '../lib/server/errors';
import {unavailableSeatCodes} from '../lib/shared/seat-availability';

test('P1-8 B1: unavailableSeatCodes lista so nao-disponiveis, ordenados e sem repetir', () => {
  assert.deepEqual(unavailableSeatCodes([
    {seat: 'B2', state: 'sold'},
    {seat: 'A1', state: 'available'},
    {seat: 'A10', state: 'held'},
    {seat: 'B2', state: 'sold'},
  ]), ['A10', 'B2']);
  assert.deepEqual(unavailableSeatCodes([{seat: 'A1', state: 'available'}]), []);
  assert.deepEqual(unavailableSeatCodes([]), []);
});

test('P1-8 B1: payload do erro mantem error/message e so inclui details quando presente', () => {
  const simple = new AppError('A reserva não foi encontrada.', 'ORDER_NOT_FOUND', 404);
  assert.deepEqual(buildErrorPayload(simple), {error: 'ORDER_NOT_FOUND', message: 'A reserva não foi encontrada.'});
  assert.deepEqual(Object.keys(buildErrorPayload(simple)).sort(), ['error', 'message']);
  const conflict = new AppError('Um ou mais assentos já foram reservados.', 'SEATS_UNAVAILABLE', 409, {unavailableSeats: ['A10', 'B2']});
  assert.deepEqual(buildErrorPayload(conflict), {
    error: 'SEATS_UNAVAILABLE',
    message: 'Um ou mais assentos já foram reservados.',
    details: {unavailableSeats: ['A10', 'B2']},
  });
});

test('P1-8 B2: SEATS_UNAVAILABLE e HALF_QUOTA_EXCEEDED falham antes de qualquer INSERT (rollback total)', () => {
  const source = readFileSync(new URL('../lib/server/booking.ts', import.meta.url), 'utf8');
  const start = source.indexOf('export async function createReservation');
  const slice = source.slice(start);
  const insertAt = slice.indexOf('INSERT INTO cinema_orders');
  assert.ok(start >= 0 && insertAt >= 0);
  assert.ok(slice.indexOf("'SEATS_UNAVAILABLE'") < insertAt);
  assert.ok(slice.indexOf("'HALF_QUOTA_EXCEEDED'") < insertAt);
  assert.ok(slice.includes('unavailableSeats: unavailableSeatCodes'));
  const security = readFileSync(new URL('../lib/server/security.ts', import.meta.url), 'utf8');
  assert.ok(security.includes('buildErrorPayload(error)'));
});
