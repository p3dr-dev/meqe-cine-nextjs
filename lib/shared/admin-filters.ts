/** Vocabulário (tipos e opções) dos filtros e ordenações do painel admin. */

export type OrderSort = 'recent' | 'oldest' | 'value-desc' | 'value-asc' | 'status';

export type AccountRoleFilter = 'all' | 'admin' | 'customer';
export type AccountSort = 'recent' | 'name' | 'role';

export const ACCOUNT_SORTS: Array<{ value: AccountSort; label: string }> = [
  { value: 'recent', label: 'Mais recentes' },
  { value: 'name', label: 'Nome (A–Z)' },
  { value: 'role', label: 'Papel (equipe primeiro)' },
];

