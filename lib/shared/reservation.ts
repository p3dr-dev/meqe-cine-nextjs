/** Validacao pura do payload de reserva, compartilhada pelo servidor e pelos testes. */
import { isValidSeatCode, normalizeSeat } from './rules';

export interface ValidatedSeat {
  seat: string;
  type: 'full' | 'half';
  halfConfirmed: boolean;
}

export interface ValidatedReservation {
  screeningId: string;
  idempotencyKey: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string | null;
  dataNoticeAccepted: true;
  seats: ValidatedSeat[];
}

export class ReservationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ReservationValidationError';
  }
}

const SCREENING_ID = /^\d{2}-\d{2}-\d{4}-\d{2}h\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateReservationPayload(body: unknown, idempotencyKey: string): ValidatedReservation {
  function invalid(message: string): never {
    throw new ReservationValidationError(message);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid('Dados da reserva inválidos.');

  const value = body as Record<string, unknown>;
  const screeningId = typeof value.screeningId === 'string' ? value.screeningId : '';
  if (!SCREENING_ID.test(screeningId)) invalid('Sessão inválida.');
  if (!UUID.test(idempotencyKey)) invalid('Chave de reserva inválida.');
  const rawSeats = value.seats;
  if (!Array.isArray(rawSeats) || rawSeats.length < 1 || rawSeats.length > 10) {
    invalid('Escolha de 1 a 10 assentos.');
  }

  const seats = rawSeats.map((entry): ValidatedSeat => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) invalid('Tipo de ingresso inválido.');
    const item = entry as Record<string, unknown>;
    const seatCode = item.seat;
    if (!isValidSeatCode(seatCode)) invalid('Assento inválido.');
    if (item.type !== 'full' && item.type !== 'half') invalid('Tipo de ingresso inválido.');
    const type = item.type;
    if (type === 'half' && item.halfConfirmed !== true) {
      invalid('Confirme a elegibilidade à meia-entrada.');
    }
    return { seat: normalizeSeat(seatCode) ?? seatCode.toUpperCase(), type, halfConfirmed: type === 'half' };
  });

  if (new Set(seats.map((item) => item.seat)).size !== seats.length) {
    invalid('O mesmo assento não pode ser reservado mais de uma vez.');
  }

  if (!value.buyer || typeof value.buyer !== 'object' || Array.isArray(value.buyer)) {
    invalid('Informe os dados do comprador.');
  }
  const buyer = value.buyer as Record<string, unknown>;
  const buyerName = typeof buyer.name === 'string' ? buyer.name.trim() : '';
  const buyerPhone = typeof buyer.phone === 'string' ? buyer.phone.replace(/\D/g, '') : '';
  const emailInput = typeof buyer.email === 'string' ? buyer.email.trim() : '';
  if (buyerName.length < 3 || buyerName.length > 120) invalid('Informe um nome entre 3 e 120 caracteres.');
  if (buyerPhone.length < 10 || buyerPhone.length > 13) invalid('Informe um telefone válido com DDD.');
  if (emailInput.length > 254 || (emailInput && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput))) {
    invalid('Informe um e-mail válido ou deixe o campo vazio.');
  }
  if (value.dataNoticeAccepted !== true) invalid('Leia e confirme o aviso sobre o uso dos dados da reserva.');

  return {
    screeningId,
    idempotencyKey,
    buyerName,
    buyerPhone,
    buyerEmail: emailInput || null,
    dataNoticeAccepted: true,
    seats,
  };
}
