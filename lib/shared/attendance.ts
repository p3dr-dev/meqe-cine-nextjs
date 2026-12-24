/** Taxas de comparecimento por sessao a partir das contagens pagas (no-show canonico do Dados:
 *  pedidos paid de sessao iniciada ha >2h sem check-in). Funcao pura, testavel sem banco. */

export interface ScreeningAttendanceCounts {
  paidOrders: number;
  paidTickets: number;
  paidCheckedInOrders: number;
  paidCheckedInTickets: number;
  seatCapacity: number;
}

export interface ScreeningAttendanceRates {
  noShowOrders: number;
  noShowTickets: number;
  taxaNoShowPedidos: number | null;
  taxaRetiradaPedidos: number | null;
  ocupacaoSessao: number | null;
}

/** Identidade pagos = retirados(pagos) + no-show; taxa com denominador 0 e n/a (null), nunca 0. */
export function summarizeScreeningAttendance(counts: ScreeningAttendanceCounts): ScreeningAttendanceRates {
  const noShowOrders = counts.paidOrders - counts.paidCheckedInOrders;
  const noShowTickets = counts.paidTickets - counts.paidCheckedInTickets;
  return {
    noShowOrders,
    noShowTickets,
    taxaNoShowPedidos: counts.paidOrders > 0 ? noShowOrders / counts.paidOrders : null,
    taxaRetiradaPedidos: counts.paidOrders > 0 ? counts.paidCheckedInOrders / counts.paidOrders : null,
    ocupacaoSessao: counts.seatCapacity > 0 ? counts.paidTickets / counts.seatCapacity : null,
  };
}
