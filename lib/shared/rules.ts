/** Regras puras reaproveitadas pelo servidor, pelo cliente e pelos testes. */

const SEAT_PATTERN = /^[A-Z][A-Z0-9_-]{0,9}$/i;

export function isValidSeatCode(value: unknown): value is string {
  return typeof value === 'string' && SEAT_PATTERN.test(value.trim());
}

export function normalizeSeat(value: string): string | null {
  const trimmed = value.trim();
  return isValidSeatCode(trimmed) ? trimmed.toUpperCase() : null;
}

/** Máscara brasileira progressiva: (DD) DDDD-DDDD ou (DD) 9DDDD-DDDD. */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return '(' + digits.slice(0, 2) + ') ' + digits.slice(2);
  if (digits.length <= 10) return '(' + digits.slice(0, 2) + ') ' + digits.slice(2, 6) + '-' + digits.slice(6);
  return '(' + digits.slice(0, 2) + ') ' + digits.slice(2, 7) + '-' + digits.slice(7);
}

/** Ordena códigos de assento naturalmente: A1, A2, … A10 (numérico, não alfabético). */
export function compareSeatCodes(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR', { numeric: true });
}

export function sortSeatCodes<T extends { seat: string }>(seats: ReadonlyArray<T>): T[] {
  return [...seats].sort((a, b) => compareSeatCodes(a.seat, b.seat));
}

/** Cota de meia-entrada: 40% da capacidade da sessão, arredondado para baixo. */
export function halfTicketQuota(seatCapacity: number): number {
  return Math.floor(Math.max(0, seatCapacity) * 0.4);
}

export function canRequestHalfTickets(seatCapacity: number, alreadyUsed: number, requested: number): boolean {
  return alreadyUsed + requested <= halfTicketQuota(seatCapacity);
}
