/** Codigos de assento indisponiveis (qualquer estado diferente de available), ordenados e sem repeticao.
 *  Puro e testavel; usado para enriquecer o 409 SEATS_UNAVAILABLE (P1-8 B1 - so codigos, sem dados pessoais). */
export function unavailableSeatCodes(seats: ReadonlyArray<{ seat: string; state: string }>): string[] {
  const unavailable = seats.filter((seat) => seat.state !== 'available').map((seat) => seat.seat);
  return [...new Set(unavailable)].sort((a, b) => a.localeCompare(b));
}
