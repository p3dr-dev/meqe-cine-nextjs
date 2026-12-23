/** Períodos do resumo do painel administrativo. */

export type KpiPeriod = 'today' | 'week' | 'all';

export const KPI_PERIODS: Array<{ value: KpiPeriod; label: string }> = [
  { value: 'today', label: 'Hoje' },
  { value: 'week', label: 'Semana' },
  { value: 'all', label: 'Tudo' },
];

/** Normaliza o período recebido da URL/estado; desconhecido vira "all". */
export function normalizeKpiPeriod(value: unknown): KpiPeriod {
  return value === 'today' || value === 'week' ? value : 'all';
}
