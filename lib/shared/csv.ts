/** Geracao do CSV de pedidos, pura e testavel. Separador ; (Excel pt-BR) e BOM UTF-8. */

export interface CsvOrder {
  id: string;
  status: string;
  title: string;
  startsAt: string;
  buyer: { name: string; phone: string; email: string | null };
  items: ReadonlyArray<{ seat: string; type: string }>;
  totalCents: number;
  expiresAt: string;
  checkedInAt?: string | null;
}

export const CSV_HEADER = [
  'codigo', 'status', 'filme', 'sessao', 'nome', 'telefone', 'email', 'assentos', 'total_centavos', 'expira_em', 'retirada_em',
] as const;

/** Escapa uma celula: aspas duplicadas e campo entre aspas quando ha separador, aspas ou quebra. */
export function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return /[";\n\r]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export interface CsvAccount {
  name: string;
  email: string;
  role: string;
  createdAt: string;
  activeSessions: number;
}

export const ACCOUNT_CSV_HEADER = ['nome', 'email', 'papel', 'criada_em', 'sessoes_ativas'] as const;

/** CSV da lista de contas do painel: papel legível, data de criação e sessões ativas. */
export function accountsToCsv(accounts: ReadonlyArray<CsvAccount>): string {
  const rows = accounts.map((account) => [
    account.name,
    account.email,
    account.role === 'admin' ? 'equipe' : 'cliente',
    account.createdAt,
    account.activeSessions,
  ]);
  const body = [ACCOUNT_CSV_HEADER, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
  return '\uFEFF' + body;
}

export interface CsvReportDay {
  date: string;
  revenueCents: number;
  paidOrders: number;
  paidTickets: number;
  checkedInOrders: number;
  checkedInTickets: number;
}

/** Colunas canonicas do relatorio P0-3: pedidos de cinema_orders, ingressos de cinema_order_items. */
export const REPORT_CSV_HEADER = [
  'data', 'receita_centavos', 'pedidos_pagos', 'ingressos_pagos', 'pedidos_retirados', 'ingressos_retirados',
] as const;

/** CSV diario do relatorio: uma linha por dia, na mesma ordem da serie recebida. */
export function reportSeriesToCsv(series: ReadonlyArray<CsvReportDay>): string {
  const rows = series.map((item) => [
    item.date, item.revenueCents, item.paidOrders, item.paidTickets, item.checkedInOrders, item.checkedInTickets,
  ]);
  const body = [REPORT_CSV_HEADER, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
  return '\uFEFF' + body;
}

export function ordersToCsv(orders: ReadonlyArray<CsvOrder>): string {
  const rows = orders.map((order) => [
    order.id,
    order.status,
    order.title,
    order.startsAt,
    order.buyer.name,
    order.buyer.phone,
    order.buyer.email ?? '',
    order.items.map((item) => item.seat + ' (' + (item.type === 'half' ? 'meia' : 'inteira') + ')').join(' '),
    order.totalCents,
    order.expiresAt,
    order.checkedInAt ?? '',
  ]);
  const body = [CSV_HEADER, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
  return '\uFEFF' + body;
}
