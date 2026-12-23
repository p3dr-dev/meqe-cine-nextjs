/** Cálculo puro da paginação da lista de contas do painel. */

import type { AccountRoleFilter } from './admin-filters';

export interface Identified {
  id: string;
}

/** URL da listagem de contas com limite, deslocamento, busca e papel. */
export function accountListQuery(input: {
  limit: number;
  offset: number;
  query?: string;
  role?: AccountRoleFilter;
  sort?: string;
  format?: 'csv';
}): string {
  const params = new URLSearchParams({ limite: String(input.limit), offset: String(input.offset) });
  if (input.format === 'csv') params.set('format', 'csv');
  const term = input.query?.trim();
  if (term) params.set('q', term);
  if (input.role && input.role !== 'all') params.set('role', input.role);
  if (input.sort && input.sort !== 'recent') params.set('sort', input.sort);
  return '/api/admin/contas?' + params.toString();
}

/** Junta uma página nova à lista carregada, sem duplicar itens (a ordem do servidor é preservada). */
export function mergePage<T extends Identified>(current: ReadonlyArray<T>, page: ReadonlyArray<T>): T[] {
  const seen = new Set(current.map((item) => item.id));
  return [...current, ...page.filter((item) => !seen.has(item.id))];
}

/** URL da lista administrativa de pedidos com página, busca e status (ou do CSV com os mesmos filtros). */
export function adminOrdersQuery(input: {
  limit: number;
  offset: number;
  query?: string;
  status?: string;
  screeningId?: string;
  sort?: string;
  from?: string;
  to?: string;
  format?: 'csv';
}): string {
  const params = new URLSearchParams({ limite: String(input.limit), offset: String(input.offset) });
  if (input.format === 'csv') params.set('format', 'csv');
  const term = input.query?.trim();
  if (term) params.set('q', term);
  if (input.status && input.status !== 'all') params.set('status', input.status);
  if (input.screeningId && input.screeningId !== 'all') params.set('screeningId', input.screeningId);
  if (input.sort && input.sort !== 'recent') params.set('sort', input.sort);
  if (input.from) params.set('from', input.from);
  if (input.to) params.set('to', input.to);
  return '/api/admin/pedidos?' + params.toString();
}

/** URL da auditoria de contas com limite, deslocamento, ação e período. */
export function auditListQuery(input: {
  limit: number;
  offset: number;
  action?: string;
  from?: string;
  to?: string;
}): string {
  const params = new URLSearchParams({ limite: String(input.limit), offset: String(input.offset) });
  if (input.action && input.action !== 'all') params.set('action', input.action);
  if (input.from) params.set('from', input.from);
  if (input.to) params.set('to', input.to);
  return '/api/admin/auditoria?' + params.toString();
}

/** URL do CSV da auditoria respeitando ação e período. */
export function auditCsvQuery(input: { action?: string; from?: string; to?: string }): string {
  const params = new URLSearchParams({ format: 'csv' });
  if (input.action && input.action !== 'all') params.set('action', input.action);
  if (input.from) params.set('from', input.from);
  if (input.to) params.set('to', input.to);
  return '/api/admin/auditoria?' + params.toString();
}

/** URL das reservas da conta com limite, deslocamento e filtro de status. */
export function userOrdersQuery(input: { limit: number; offset: number; status?: string }): string {
  const params = new URLSearchParams({ limite: String(input.limit), offset: String(input.offset) });
  if (input.status && input.status !== 'all') params.set('status', input.status);
  return '/api/minhas-reservas?' + params.toString();
}

/** Ainda há itens no servidor além dos carregados. */
export function hasMoreAccounts(loaded: number, total: number): boolean {
  return loaded < total;
}

/** Quantas contas ainda faltam carregar. */
export function remainingAccounts(loaded: number, total: number): number {
  return Math.max(total - loaded, 0);
}
