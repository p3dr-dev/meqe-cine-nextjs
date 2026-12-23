/** Status de uma reserva do cliente: rótulos e filtro da lista da conta. */

export const ORDER_STATUS_LABELS: Record<string, string> = {
  held: 'Pré-reserva ativa',
  paid: 'Pago na bilheteria',
  expired: 'Expirada',
  cancelled: 'Cancelada',
};

export const ORDER_STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'Todas' },
  { value: 'held', label: 'Ativas' },
  { value: 'paid', label: 'Pagas' },
  { value: 'expired', label: 'Expiradas' },
  { value: 'cancelled', label: 'Canceladas' },
];

export function statusCounts(orders: ReadonlyArray<{ status: string }>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const order of orders) counts[order.status] = (counts[order.status] ?? 0) + 1;
  return counts;
}
