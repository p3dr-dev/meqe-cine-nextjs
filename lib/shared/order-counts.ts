export interface OrderCounts {
  all: number;
  held: number;
  paid: number;
}

/** Consolida as contagens por status vindas do banco (só aguardando e pagos entram). */
export function summarizeOrderCounts(rows: ReadonlyArray<{ status: string; count: number | string }>): OrderCounts {
  const counts: OrderCounts = { all: 0, held: 0, paid: 0 };
  for (const row of rows) {
    const value = Number(row.count);
    if (!Number.isFinite(value) || value <= 0) continue;
    if (row.status === 'held') counts.held += value;
    else if (row.status === 'paid') counts.paid += value;
    else continue;
    counts.all += value;
  }
  return counts;
}
