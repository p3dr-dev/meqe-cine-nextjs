'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ACCOUNT_SORTS,
  type AccountRoleFilter,
  type AccountSort,
  type OrderSort,
} from '@/lib/shared/admin-filters';
import { auditActionLabel } from '@/lib/shared/audit';
import { KPI_PERIODS, type KpiPeriod } from '@/lib/shared/kpi';
import { accountListQuery, adminOrdersQuery, auditCsvQuery, auditListQuery, hasMoreAccounts, mergePage } from '@/lib/shared/pagination';

interface Screening {
  id: string;
  title: string;
  startsAt: string;
  seatCapacity: number;
  availableSeats: number;
  halfTicketsRemaining: number;
  salesEnabled: boolean;
  orderCount: number;
  soldSeats: number;
  heldSeats: number;
  revenueCents: number;
  seatCodes: string[];
}

interface AdminOrder {
  id: string;
  screeningId: string;
  title: string;
  startsAt: string;
  buyer: { name: string; phone: string; email: string | null };
  status: 'held' | 'paid';
  totalCents: number;
  expiresAt: string;
  paidAt: string | null;
  checkedInAt: string | null;
  items: Array<{ seat: string; type: 'full' | 'half'; priceCents: number }>;
}

interface DailyReport {
  date: string;
  days: number;
  revenueCents: number;
  paidOrders: number;
  paidTickets: number;
  checkedInOrders: number;
  checkedInTickets: number;
}

interface AccountSummary {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'customer';
  createdAt: string;
  activeSessions: number;
}

interface AuditEntry {
  id: string;
  action: string;
  actor: string;
  targetName: string;
  targetEmail: string;
  createdAt: string;
}

type ScreeningFilter = 'all' | 'open' | 'closed';
type OrderFilter = 'all' | 'held' | 'paid';

const SCREENING_FILTERS: Array<{ value: ScreeningFilter; label: string }> = [
  { value: 'all', label: 'Todas' },
  { value: 'open', label: 'Vendas abertas' },
  { value: 'closed', label: 'Vendas fechadas' },
];

const ORDER_FILTERS: Array<{ value: OrderFilter; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'held', label: 'Aguardando' },
  { value: 'paid', label: 'Pagos' },
];

const ACCOUNT_PAGE_SIZE = 25;
const ORDER_PAGE_SIZE = 50;
const AUDIT_PAGE_SIZE = 20;

const ACCOUNT_FILTERS: Array<{ value: AccountRoleFilter; label: string }> = [
  { value: 'all', label: 'Todas' },
  { value: 'admin', label: 'Equipe' },
  { value: 'customer', label: 'Clientes' },
];

const ORDER_SORTS: Array<{ value: OrderSort; label: string }> = [
  { value: 'recent', label: 'Sessão mais próxima' },
  { value: 'oldest', label: 'Sessão mais distante' },
  { value: 'value-desc', label: 'Maior valor' },
  { value: 'value-asc', label: 'Menor valor' },
  { value: 'status', label: 'Status (aguardando primeiro)' },
];

function money(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function localDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: 'no-store', ...init });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message ?? 'Não foi possível concluir a operação.');
  return result as T;
}

export default function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [accountEmail, setAccountEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [error, setError] = useState('');
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [orderScreenings, setOrderScreenings] = useState<Array<{ id: string; title: string; startsAt: string }>>([]);
  const [orderCounts, setOrderCounts] = useState({ all: 0, held: 0, paid: 0 });
  const [loadingMoreOrders, setLoadingMoreOrders] = useState(false);
  const [verified, setVerified] = useState<Record<string, string[]>>({});
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [seatCodes, setSeatCodes] = useState('');
  const [screeningQuery, setScreeningQuery] = useState('');
  const [screeningFilter, setScreeningFilter] = useState<ScreeningFilter>('all');
  const [orderQuery, setOrderQuery] = useState('');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [orderSort, setOrderSort] = useState<OrderSort>('recent');
  const [orderScreening, setOrderScreening] = useState('all');
  const [orderFrom, setOrderFrom] = useState('');
  const [orderTo, setOrderTo] = useState('');
  const [seatRows, setSeatRows] = useState(6);
  const [seatCols, setSeatCols] = useState(10);
  const [includePcd, setIncludePcd] = useState(true);
  const [kpiPeriod, setKpiPeriod] = useState<KpiPeriod>('all');
  const [kpiSummary, setKpiSummary] = useState<{ sessionsOpen: number; waitingOrders: number; paidOrders: number; paidTickets: number; checkedInOrders: number; checkedInTickets: number; revenueCents: number } | null>(null);
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [reportDays, setReportDays] = useState(1);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditAction, setAuditAction] = useState('all');
  const [auditFrom, setAuditFrom] = useState('');
  const [auditTo, setAuditTo] = useState('');
  const [auditActions, setAuditActions] = useState<Array<{ action: string; count: number }>>([]);
  const [auditLoaded, setAuditLoaded] = useState(false);
  const [loadingMoreAudit, setLoadingMoreAudit] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountEmail, setNewAccountEmail] = useState('');
  const [newAccountPassword, setNewAccountPassword] = useState('');
  const [accountMessage, setAccountMessage] = useState('');
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [accountsTotal, setAccountsTotal] = useState(0);
  const [accountCounts, setAccountCounts] = useState({ all: 0, admin: 0, customer: 0 });
  const [accountsLoaded, setAccountsLoaded] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [accountQuery, setAccountQuery] = useState('');
  const [accountRoleFilter, setAccountRoleFilter] = useState<AccountRoleFilter>('all');
  const [accountSort, setAccountSort] = useState<AccountSort>('recent');
  const [seatsEditingId, setSeatsEditingId] = useState<string | null>(null);
  const [seatsDraft, setSeatsDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editStartsAt, setEditStartsAt] = useState('');

  useEffect(() => {
    if (!authenticated) return;
    const shortcuts: Record<string, string> = {
      '1': 'screening-search',
      '2': 'order-search',
      '3': 'order-sort',
      '4': 'order-csv',
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const id = shortcuts[event.key];
      if (!id) return;
      const element = document.getElementById(id);
      if (!element) return;
      event.preventDefault();
      element.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authenticated]);

  const loadScreenings = useCallback(async () => {
    setScreenings((await apiJson<{ screenings: Screening[] }>('/api/admin/sessoes')).screenings);
  }, []);

  const orderRequest = useRef(0);
  const loadOrders = useCallback(async (offset = 0) => {
    const requestId = ++orderRequest.current;
    const data = await apiJson<{
      orders: AdminOrder[];
      total: number;
      screenings: Array<{ id: string; title: string; startsAt: string }>;
      counts: { all: number; held: number; paid: number };
    }>(
      adminOrdersQuery({
        limit: ORDER_PAGE_SIZE,
        offset,
        query: orderQuery,
        status: orderFilter,
        screeningId: orderScreening,
        sort: orderSort,
        from: orderFrom,
        to: orderTo,
      }),
    );
    if (requestId !== orderRequest.current) return; // resposta de um filtro antigo
    setOrders((previous) => (offset === 0 ? data.orders : mergePage(previous, data.orders)));
    setOrdersTotal(data.total);
    setOrderScreenings(data.screenings);
    setOrderCounts(data.counts);
  }, [orderQuery, orderFilter, orderScreening, orderSort, orderFrom, orderTo]);

  const load = useCallback(async () => {
    setError('');
    try {
      await Promise.all([loadScreenings(), loadOrders()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível carregar os dados administrativos.');
    }
  }, [loadScreenings, loadOrders]);

  const loadReport = useCallback(async () => {
    try {
      setDailyReport(await apiJson<DailyReport>('/api/admin/relatorio?dias=' + reportDays));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível carregar o relatório.');
    }
  }, [reportDays]);

  useEffect(() => {
    if (!authenticated) return;
    void loadReport();
  }, [authenticated, loadReport]);

  const loadAudit = useCallback(async (offset = 0) => {
    try {
      const data = await apiJson<{
        entries: AuditEntry[];
        total: number;
        actions: Array<{ action: string; count: number }>;
      }>(auditListQuery({ limit: AUDIT_PAGE_SIZE, offset, action: auditAction, from: auditFrom, to: auditTo }));
      setAudit((previous) => (offset === 0 ? data.entries : mergePage(previous, data.entries)));
      setAuditTotal(data.total);
      setAuditActions(data.actions);
    } catch {
      // A auditoria é secundária: uma falha não impede o uso do painel.
    } finally {
      setAuditLoaded(true);
    }
  }, [auditAction, auditFrom, auditTo]);

  async function loadMoreAudit() {
    setLoadingMoreAudit(true);
    try {
      await loadAudit(audit.length);
    } finally {
      setLoadingMoreAudit(false);
    }
  }

  const accountRequest = useRef(0);

  const loadAccounts = useCallback(async (offset = 0) => {
    const requestId = ++accountRequest.current;
    try {
      const data = await apiJson<{
        accounts: AccountSummary[];
        total: number;
        counts: { all: number; admin: number; customer: number };
      }>(accountListQuery({ limit: ACCOUNT_PAGE_SIZE, offset, query: accountQuery, role: accountRoleFilter, sort: accountSort }));
      if (requestId !== accountRequest.current) return; // resposta de uma busca antiga
      setAccounts((previous) => (offset === 0 ? data.accounts : mergePage(previous, data.accounts)));
      setAccountsTotal(data.total);
      setAccountCounts(data.counts);
    } catch {
      // A listagem é secundária: uma falha não impede o uso do painel.
    } finally {
      if (requestId === accountRequest.current) setAccountsLoaded(true);
    }
  }, [accountQuery, accountRoleFilter, accountSort]);

  async function loadMoreAccounts() {
    setLoadingMore(true);
    try {
      await loadAccounts(accounts.length);
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    if (!authenticated) return;
    void loadAudit();
  }, [authenticated, loadAudit]);

  // Busca e filtro rodam no servidor; o atraso curto evita uma requisição por tecla.
  useEffect(() => {
    if (!authenticated) return;
    const timer = setTimeout(() => { void loadAccounts(); }, 300);
    return () => clearTimeout(timer);
  }, [authenticated, loadAccounts]);

  useEffect(() => {
    let active = true;
    apiJson<{ authenticated: boolean }>('/api/admin/auth')
      .then(() => {
        if (active) setAuthenticated(true);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        if (reason instanceof Error && /autenticação administrativa não está configurada/i.test(reason.message)) {
          setError(reason.message);
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    void loadScreenings().catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : 'Não foi possível carregar as sessões.');
    });
  }, [authenticated, loadScreenings]);

  const loadSummary = useCallback(async () => {
    try {
      setKpiSummary(await apiJson<{ sessionsOpen: number; waitingOrders: number; paidOrders: number; paidTickets: number; checkedInOrders: number; checkedInTickets: number; revenueCents: number }>(
        '/api/admin/resumo?periodo=' + kpiPeriod,
      ));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível carregar o resumo.');
    }
  }, [kpiPeriod]);

  useEffect(() => {
    if (authenticated) void loadSummary();
  }, [authenticated, loadSummary]);

  /** Recarrega os dados do painel e os KPIs do resumo (após ações da equipe ou "Atualizar"). */
  const reloadAll = useCallback(async () => {
    await Promise.all([load(), loadSummary()]);
  }, [load, loadSummary]);

  // Busca e filtro de status dos pedidos rodam no servidor; o atraso curto evita uma requisição por tecla.
  useEffect(() => {
    if (!authenticated) return;
    const timer = setTimeout(() => {
      void loadOrders().catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'Não foi possível carregar os pedidos.');
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [authenticated, loadOrders]);

  const halfSeatsByOrder = useMemo(() => new Map(
    orders.map((order) => [order.id, order.items.filter((item) => item.type === 'half').map((item) => item.seat)]),
  ), [orders]);

  const filteredScreenings = useMemo(() => {
    const term = screeningQuery.trim().toLowerCase();
    return screenings.filter((screening) => {
      if (screeningFilter === 'open' && !screening.salesEnabled) return false;
      if (screeningFilter === 'closed' && screening.salesEnabled) return false;
      if (!term) return true;
      return screening.title.toLowerCase().includes(term) || screening.id.toLowerCase().includes(term);
    });
  }, [screenings, screeningQuery, screeningFilter]);

  function generateSeatMap() {
    const rows = Math.min(Math.max(seatRows || 1, 1), 26);
    const cols = Math.min(Math.max(seatCols || 1, 1), 30);
    const seats: string[] = [];
    for (let row = 0; row < rows; row += 1) {
      const letter = String.fromCharCode(65 + row);
      for (let column = 1; column <= cols; column += 1) seats.push(letter + column);
    }
    if (includePcd) seats.push('PCD-1', 'PCD-2');
    setSeatCodes(seats.join(', '));
  }

  async function loginWithAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiJson('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: accountEmail, password: accountPassword }),
      });
      // Só entra no painel se a conta tiver papel de administrador.
      await apiJson('/api/admin/auth');
      setAccountPassword('');
      setAuthenticated(true);
      await reloadAll();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível entrar com a conta.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await apiJson('/api/admin/auth', { method: 'DELETE' });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível encerrar a sessão.');
    } finally {
      setAuthenticated(false);
      setOrders([]);
      setScreenings([]);
      setBusy(false);
    }
  }

  async function createScreening(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const seats = seatCodes.split(/[\s,;]+/).map((seat) => seat.trim().toUpperCase()).filter(Boolean);
      // datetime-local não carrega fuso: o horário é interpretado como America/Sao_Paulo (-03:00).
      const startsAtIso = /Z$|[+-]\d{2}:\d{2}$/.test(startsAt) ? startsAt : startsAt + ':00-03:00';
      await apiJson('/api/admin/sessoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, startsAt: startsAtIso, seats }),
      });
      setTitle('');
      setStartsAt('');
      setSeatCodes('');
      await reloadAll();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível criar a sessão.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleScreeningSales(screening: Screening) {
    const action = screening.salesEnabled ? 'Fechar' : 'Reabrir';
    if (!window.confirm(`${action} as vendas para “${screening.title}” em ${localDateTime(screening.startsAt)}?`)) return;
    setBusy(true);
    setError('');
    try {
      await apiJson(`/api/admin/sessoes/${encodeURIComponent(screening.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ salesEnabled: !screening.salesEnabled }),
      });
      await reloadAll();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível fechar as vendas.');
    } finally {
      setBusy(false);
    }
  }

  function toDateTimeInput(value: string) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(value));
    const field = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return field.year + '-' + field.month + '-' + field.day + 'T' + field.hour + ':' + field.minute;
  }

  function startEdit(screening: Screening) {
    setEditingId(screening.id);
    setEditTitle(screening.title);
    setEditStartsAt(toDateTimeInput(screening.startsAt));
    setError('');
  }

  async function saveEdit(screening: Screening) {
    setBusy(true);
    setError('');
    try {
      const startsAtIso = /Z$|[+-]\d{2}:\d{2}$/.test(editStartsAt) ? editStartsAt : editStartsAt + ':00-03:00';
      await apiJson('/api/admin/sessoes/' + encodeURIComponent(screening.id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editTitle, startsAt: startsAtIso }),
      });
      setEditingId(null);
      await reloadAll();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar a sessão.');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResetMessage('');
    try {
      const result = await apiJson<{ user: { email: string }; sessionsRevoked: number }>('/api/admin/contas/senha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail, newPassword: resetNewPassword }),
      });
      setResetMessage('Senha de ' + result.user.email + ' redefinida · ' + result.sessionsRevoked + ' sessão(ões) encerrada(s).');
      setResetEmail('');
      setResetNewPassword('');
      await loadAudit();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível redefinir a senha.');
    } finally {
      setBusy(false);
    }
  }

  async function createStaffAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setAccountMessage('');
    try {
      const result = await apiJson<{ user: { email: string } }>('/api/admin/contas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newAccountName, email: newAccountEmail, password: newAccountPassword }),
      });
      setAccountMessage('Conta de administrador criada para ' + result.user.email + '.');
      setNewAccountName('');
      setNewAccountEmail('');
      setNewAccountPassword('');
      await Promise.all([loadAudit(), loadAccounts()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível criar a conta.');
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(account: AccountSummary) {
    const nextRole = account.role === 'admin' ? 'customer' : 'admin';
    const question = nextRole === 'admin'
      ? `Promover ${account.name} (${account.email}) a administrador?`
      : `Rebaixar ${account.name} (${account.email}) a cliente?`;
    if (!window.confirm(question)) return;
    setBusy(true);
    setError('');
    try {
      await apiJson('/api/admin/contas/' + encodeURIComponent(account.id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole }),
      });
      await Promise.all([loadAccounts(), loadAudit()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível alterar o papel da conta.');
    } finally {
      setBusy(false);
    }
  }

  async function revokeSessions(account: AccountSummary) {
    if (!window.confirm(`Encerrar todas as sessões de ${account.name} (${account.email})? Ela precisará entrar novamente.`)) return;
    setBusy(true);
    setError('');
    setAccountMessage('');
    try {
      const result = await apiJson<{ sessionsRevoked: number }>(
        '/api/admin/contas/' + encodeURIComponent(account.id) + '/sessoes',
        { method: 'DELETE' },
      );
      setAccountMessage(result.sessionsRevoked + ' sessão(ões) encerrada(s) para ' + account.email + '.');
      await Promise.all([loadAccounts(), loadAudit()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível encerrar as sessões.');
    } finally {
      setBusy(false);
    }
  }

  async function removeAccount(account: AccountSummary) {
    if (!window.confirm(`Excluir a conta ${account.name} (${account.email})? Essa ação não pode ser desfeita.`)) return;
    setBusy(true);
    setError('');
    setAccountMessage('');
    try {
      await apiJson('/api/admin/contas/' + encodeURIComponent(account.id), { method: 'DELETE' });
      setAccountMessage('Conta ' + account.email + ' excluída.');
      await Promise.all([loadAccounts(), loadAudit()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível excluir a conta.');
    } finally {
      setBusy(false);
    }
  }

  function startSeatsEdit(screening: Screening) {
    setSeatsEditingId(screening.id);
    setSeatsDraft(screening.seatCodes.join(', '));
    setError('');
  }

  async function saveSeats(screening: Screening) {
    setBusy(true);
    setError('');
    try {
      const seats = seatsDraft.split(/[\s,;]+/).map((seat) => seat.trim().toUpperCase()).filter(Boolean);
      await apiJson('/api/admin/sessoes/' + encodeURIComponent(screening.id) + '/assentos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seats }),
      });
      setSeatsEditingId(null);
      await reloadAll();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o mapa de assentos.');
    } finally {
      setBusy(false);
    }
  }

  async function removeScreening(screening: Screening) {
    if (!window.confirm(`Excluir a sessão "${screening.title}" de ${localDateTime(screening.startsAt)}? Essa ação não pode ser desfeita.`)) return;
    setBusy(true);
    setError('');
    try {
      await apiJson('/api/admin/sessoes/' + encodeURIComponent(screening.id), { method: 'DELETE' });
      await reloadAll();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível excluir a sessão.');
    } finally {
      setBusy(false);
    }
  }

  async function loadMoreOrders() {
    setLoadingMoreOrders(true);
    try {
      await loadOrders(orders.length);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível carregar mais pedidos.');
    } finally {
      setLoadingMoreOrders(false);
    }
  }

  async function settle(order: AdminOrder, action: 'mark-paid' | 'cancel' | 'check-in') {
    if (action === 'cancel' && !window.confirm(`Cancelar a pré-reserva ${order.id}? Os assentos serão liberados.`)) return;
    setBusy(true);
    setError('');
    try {
      await apiJson(`/api/admin/pedidos/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          verifiedHalfSeats: action === 'mark-paid' ? verified[order.id] ?? [] : [],
        }),
      });
      await reloadAll();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível atualizar o pedido.');
    } finally {
      setBusy(false);
    }
  }

  if (checking) return <div className="panel" role="status">Verificando acesso…</div>;

  if (!authenticated) {
    return (
      <div className="admin-login-stack">
        <form className="panel admin-login" onSubmit={loginWithAccount}>
          <div className="eyebrow">Área administrativa</div>
          <h1 className="admin-login-title">Acesso da equipe</h1>
          <p className="muted">Entre com a conta de administrador cadastrada pelo cinema.</p>
          <div className="field">
            <label htmlFor="account-login-email">E-mail</label>
            <input id="account-login-email" type="email" autoComplete="email" required value={accountEmail} onChange={(event) => setAccountEmail(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="account-login-password">Senha</label>
            <input id="account-login-password" type="password" autoComplete="current-password" required minLength={8} value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} />
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <nav className="skip-links" aria-label="Ir direto para">
        <a className="skip-link" href="#admin-screenings-title">Pular para sessões</a>
        <a className="skip-link" href="#admin-orders-title">Pular para pedidos</a>
      </nav>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">Meqe Cine</div>
          <h1 className="admin-title">Administração</h1>
          <p className="muted">Gerencie sessões e confirme pagamentos feitos na bilheteria.</p>
        </div>
        <div className="admin-actions">
          <button className="btn secondary" onClick={() => void reloadAll()} disabled={busy}>Atualizar</button>
          <button className="btn ghost" onClick={() => void logout()} disabled={busy}>Sair</button>
        </div>
      </div>

      <nav className="admin-subnav" aria-label="Seções do painel">
        <a href="#admin-resumo">Resumo</a>
        <a href="#admin-screenings">Sessões</a>
        <a href="#admin-orders">Pedidos</a>
        <a href="#nova-sessao">Nova sessão</a>
        <a href="#admin-contas">Contas</a>
      </nav>

      <div className="admin-kpi-bar" id="admin-resumo">
        <span className="muted-sm">Período do resumo:</span>
        <div className="admin-filters" role="group" aria-label="Período do resumo">
          {KPI_PERIODS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={'chip' + (kpiPeriod === option.value ? ' active' : '')}
              aria-pressed={kpiPeriod === option.value}
              onClick={() => setKpiPeriod(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {dailyReport && (
        <div className="daily-report" role="status">
          <div className="admin-filters" role="group" aria-label="Período do relatório">
            {[1, 7].map((value) => (
              <button
                key={value}
                type="button"
                className={'chip' + (reportDays === value ? ' active' : '')}
                aria-pressed={reportDays === value}
                onClick={() => setReportDays(value)}
              >
                {value === 1 ? 'Hoje' : '7 dias'}
              </button>
            ))}
          </div>
          <strong>{dailyReport.days === 1 ? 'Hoje' : 'Últimos ' + dailyReport.days + ' dias'} · {dailyReport.date}</strong>
          <span>{dailyReport.revenueCents.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} em receita</span>
          <span>{dailyReport.paidOrders} pedidos pagos</span>
          <span>{dailyReport.paidTickets} ingressos pagos</span>
          <span>{dailyReport.checkedInOrders} pedidos retirados</span>
          <span>{dailyReport.checkedInTickets} ingressos retirados</span>
          <span className="muted">Pedido = compra de 1 a 10 assentos; ingresso = cada assento; retirado = check-in do pedido inteiro.</span>{' '}<span><a href="company/data/METRICS.md">Definição canônica</a></span>
          <a className="link-button" href={'/api/admin/relatorio?format=csv&dias=' + reportDays}>Exportar CSV</a>
        </div>
      )}

      <div className="admin-kpis" aria-label="Resumo do cinema">
        <div className="kpi"><strong>{kpiSummary?.sessionsOpen ?? '…'}</strong><span>Sessões com vendas abertas</span></div>
        <div className="kpi"><strong>{kpiSummary?.waitingOrders ?? '…'}</strong><span>Pedidos aguardando pagamento</span></div>
        <div className="kpi"><strong>{kpiSummary?.paidOrders ?? '…'}</strong><span>Pedidos pagos</span></div>
        <div className="kpi"><strong>{kpiSummary?.paidTickets ?? '…'}</strong><span>Ingressos pagos</span></div>
        <div className="kpi"><strong>{kpiSummary?.checkedInOrders ?? '…'}</strong><span>Pedidos retirados</span></div>
        <div className="kpi"><strong>{kpiSummary?.checkedInTickets ?? '…'}</strong><span>Ingressos retirados</span></div>
        <div className="kpi"><strong>{kpiSummary ? money(kpiSummary.revenueCents) : '…'}</strong><span>Recebido na bilheteria</span></div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="panel" id="admin-screenings">
        <div className="eyebrow">Programação</div>
        <h2 id="admin-screenings-title" tabIndex={-1}>Próximas sessões</h2>
        <p className="admin-shortcuts"><kbd>Alt+1</kbd> busca de sessões · <kbd>Alt+2</kbd> busca de pedidos · <kbd>Alt+3</kbd> ordenação · <kbd>Alt+4</kbd> exportar CSV</p>
        <div className="admin-toolbar">
          <div className="field admin-search">
            <label htmlFor="screening-search">Buscar sessão</label>
            <input
              id="screening-search"
              type="search"
              placeholder="Filme ou código da sessão"
              value={screeningQuery}
              onChange={(event) => setScreeningQuery(event.target.value)}
            />
          </div>
          <div className="admin-filters" role="group" aria-label="Filtrar sessões por status">
            {SCREENING_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={'chip' + (screeningFilter === option.value ? ' active' : '')}
                aria-pressed={screeningFilter === option.value}
                onClick={() => setScreeningFilter(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="ticket-list">
          {filteredScreenings.length ? filteredScreenings.map((screening) => (
            <div className="ticket-card admin-card" key={screening.id}>
              <div>
                <h3>{screening.title}</h3>
                <p>{localDateTime(screening.startsAt)} · {screening.salesEnabled ? 'vendas abertas' : 'vendas fechadas'} · {screening.halfTicketsRemaining} meias disponíveis</p>
                <div className="occupancy">
                  <progress value={screening.soldSeats} max={Math.max(screening.seatCapacity, 1)} aria-label={'Assentos vendidos: ' + screening.soldSeats + ' de ' + screening.seatCapacity} />
                  <span className="muted-sm">
                    {screening.soldSeats} vendidos · {screening.heldSeats} reservados · {screening.availableSeats} livres · {money(screening.revenueCents)} arrecadados
                  </span>
                </div>
              </div>
              <div className="admin-actions">
                <button className="btn ghost" onClick={() => void toggleScreeningSales(screening)} disabled={busy}>
                  {screening.salesEnabled ? 'Fechar vendas' : 'Reabrir vendas'}
                </button>
                <button className="btn ghost" onClick={() => (editingId === screening.id ? setEditingId(null) : startEdit(screening))} disabled={busy}>
                  {editingId === screening.id ? 'Cancelar edição' : 'Editar'}
                </button>
                <button
                  className="btn ghost"
                  onClick={() => (seatsEditingId === screening.id ? setSeatsEditingId(null) : startSeatsEdit(screening))}
                  disabled={busy || screening.orderCount > 0}
                  title={screening.orderCount > 0 ? 'Sessão com pedidos não pode ter o mapa alterado' : 'Editar mapa de assentos'}
                >
                  {seatsEditingId === screening.id ? 'Cancelar mapa' : 'Editar assentos'}
                </button>
                <button
                  className="btn ghost"
                  onClick={() => void removeScreening(screening)}
                  disabled={busy || screening.orderCount > 0}
                  title={screening.orderCount > 0 ? 'Sessão com pedidos não pode ser excluída' : 'Excluir sessão'}
                >
                  Excluir
                </button>
              </div>
              {seatsEditingId === screening.id && (
                <div className="admin-edit">
                  <div className="field">
                    <label htmlFor={'edit-seats-' + screening.id}>Mapa de assentos (separados por espaço, vírgula ou linha)</label>
                    <textarea id={'edit-seats-' + screening.id} rows={3} value={seatsDraft} onChange={(event) => setSeatsDraft(event.target.value)} />
                  </div>
                  <div className="admin-actions">
                    <button className="btn" onClick={() => void saveSeats(screening)} disabled={busy}>Salvar mapa</button>
                    <button className="btn ghost" onClick={() => setSeatsEditingId(null)} disabled={busy}>Descartar</button>
                  </div>
                </div>
              )}
              {editingId === screening.id && (
                <div className="admin-edit">
                  <div className="field">
                    <label htmlFor={'edit-title-' + screening.id}>Título do filme</label>
                    <input id={'edit-title-' + screening.id} value={editTitle} maxLength={160} onChange={(event) => setEditTitle(event.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor={'edit-start-' + screening.id}>Data e hora da sessão</label>
                    <input id={'edit-start-' + screening.id} type="datetime-local" value={editStartsAt} onChange={(event) => setEditStartsAt(event.target.value)} />
                  </div>
                  <div className="admin-actions">
                    <button className="btn" onClick={() => void saveEdit(screening)} disabled={busy}>Salvar alterações</button>
                    <button className="btn ghost" onClick={() => setEditingId(null)} disabled={busy}>Descartar</button>
                  </div>
                </div>
              )}
            </div>
          )) : <p className="muted">{screenings.length ? 'Nenhuma sessão corresponde à busca.' : 'Nenhuma sessão futura ativa.'}</p>}
        </div>
        <details className="admin-create" id="nova-sessao">
          <summary>Cadastrar nova sessão</summary>
          <form onSubmit={createScreening}>
            <div className="field">
              <label htmlFor="screening-title">Filme</label>
              <input id="screening-title" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="screening-start">Data e hora da sessão</label>
              <input id="screening-start" type="datetime-local" required value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
            </div>
            <div className="admin-seat-gen">
              <div className="field">
                <label htmlFor="seat-rows">Fileiras</label>
                <input id="seat-rows" type="number" min={1} max={26} value={seatRows} onChange={(event) => setSeatRows(Number(event.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="seat-cols">Assentos por fileira</label>
                <input id="seat-cols" type="number" min={1} max={30} value={seatCols} onChange={(event) => setSeatCols(Number(event.target.value))} />
              </div>
              <label className="checkbox">
                <input type="checkbox" checked={includePcd} onChange={(event) => setIncludePcd(event.target.checked)} />
                Incluir 2 assentos PCD
              </label>
              <button type="button" className="btn secondary" onClick={generateSeatMap}>Gerar mapa</button>
            </div>
            <div className="field">
              <label htmlFor="screening-seats">Mapa de assentos (separados por espaço, vírgula ou linha)</label>
              <textarea id="screening-seats" required rows={3} value={seatCodes} onChange={(event) => setSeatCodes(event.target.value)} placeholder="A1, A2, A3, B1, B2, PCD-1" />
            </div>
            <button className="btn" type="submit" disabled={busy}>Cadastrar sessão</button>
          </form>
        </details>
      </section>

      <section className="panel" id="admin-orders">
        <div className="eyebrow">Bilheteria</div>
        <h2 id="admin-orders-title" tabIndex={-1}>Reservas e pagamentos recentes</h2>
        <div className="admin-toolbar">
          <div className="field admin-search">
            <label htmlFor="order-search">Buscar pedido</label>
            <input
              id="order-search"
              type="search"
              placeholder="Nome, telefone, código ou filme"
              value={orderQuery}
              onChange={(event) => setOrderQuery(event.target.value)}
            />
          </div>
          <div className="admin-filters" role="group" aria-label="Filtrar pedidos por status">
            {ORDER_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={'chip' + (orderFilter === option.value ? ' active' : '')}
                aria-pressed={orderFilter === option.value}
                onClick={() => setOrderFilter(option.value)}
              >
                {option.label} ({option.value === 'all' ? orderCounts.all : option.value === 'held' ? orderCounts.held : orderCounts.paid})
              </button>
            ))}
          </div>
          <div className="admin-sort">
            <label htmlFor="order-screening">Sessão</label>
            <select id="order-screening" value={orderScreening} onChange={(event) => setOrderScreening(event.target.value)}>
              <option value="all">Todas as sessões</option>
              {orderScreenings.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.title} · {localDateTime(option.startsAt)}
                </option>
              ))}
            </select>
          </div>
          <div className="period-filter">
            <label>
              De
              <input type="date" value={orderFrom} max={orderTo || undefined} onChange={(event) => setOrderFrom(event.target.value)} />
            </label>
            <label>
              Até
              <input type="date" value={orderTo} min={orderFrom || undefined} onChange={(event) => setOrderTo(event.target.value)} />
            </label>
            {(orderFrom || orderTo) && (
              <button className="link-button" type="button" onClick={() => { setOrderFrom(''); setOrderTo(''); }}>
                Limpar
              </button>
            )}
          </div>
          <div className="admin-sort">
            <label htmlFor="order-sort">Ordenar por</label>
            <select id="order-sort" value={orderSort} onChange={(event) => setOrderSort(event.target.value as OrderSort)}>
              {ORDER_SORTS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <a
            className="btn secondary"
            id="order-csv"
            href={adminOrdersQuery({
              limit: ORDER_PAGE_SIZE,
              offset: 0,
              query: orderQuery,
              status: orderFilter,
              screeningId: orderScreening,
              sort: orderSort,
              from: orderFrom,
              to: orderTo,
              format: 'csv',
            })}
          >Exportar CSV</a>
        </div>
        <div className="ticket-list">
          {orders.length ? orders.map((order) => {
            const halfSeats = halfSeatsByOrder.get(order.id) ?? [];
            const verifiedSeats = verified[order.id] ?? [];
            return (
              <article className="ticket-card admin-order" key={order.id}>
                <div className="admin-order-heading">
                  <div>
                    <h3>{order.buyer.name}</h3>
                    <p>{order.buyer.phone}{order.buyer.email ? ` · ${order.buyer.email}` : ''}</p>
                    <p>{order.title} · {localDateTime(order.startsAt)}</p>
                    <p>Código {order.id} · Expira {localDateTime(order.expiresAt)}</p>
                    {order.paidAt && <p>Pago em {localDateTime(order.paidAt)}</p>}
                    {order.checkedInAt && <p>Pedido retirado em {localDateTime(order.checkedInAt)} ({order.items.length} {order.items.length === 1 ? 'ingresso' : 'ingressos'})</p>}
                  </div>
                  <span className="pill">{order.checkedInAt ? 'PEDIDO RETIRADO' : order.status === 'paid' ? 'PAGO' : 'AGUARDANDO'}</span>
                </div>
                <p>Assentos: {order.items.map((item) => `${item.seat} (${item.type === 'half' ? 'meia' : 'inteira'})`).join(', ')}</p>
                <p>Total: <b>{money(order.totalCents)}</b> · <Link className="link-button" href={'/reserva/' + order.id}>Abrir comprovante</Link></p>
                {order.status === 'paid' && !order.checkedInAt && (
                  <div className="admin-actions">
                    <button className="btn" onClick={() => void settle(order, 'check-in')} disabled={busy}>
                      Retirar pedido (check-in)
                    </button>
                  </div>
                )}
                {order.status === 'held' && (
                  <>
                    {halfSeats.length > 0 && (
                      <div className="admin-proof-list">
                        <p>Confira os documentos antes de confirmar a meia-entrada:</p>
                        {halfSeats.map((seat) => (
                          <label key={seat}>
                            <input
                              type="checkbox"
                              checked={verifiedSeats.includes(seat)}
                              onChange={(event) => setVerified((previous) => ({
                                ...previous,
                                [order.id]: event.target.checked
                                  ? [...new Set([...(previous[order.id] ?? []), seat])]
                                  : (previous[order.id] ?? []).filter((item) => item !== seat),
                              }))}
                            />
                            Documento conferido · poltrona {seat}
                          </label>
                        ))}
                      </div>
                    )}
                    <div className="admin-actions">
                      <button
                        className="btn"
                        onClick={() => void settle(order, 'mark-paid')}
                        disabled={busy || verifiedSeats.length !== halfSeats.length}
                      >Confirmar pagamento presencial</button>
                      <button className="btn ghost" onClick={() => void settle(order, 'cancel')} disabled={busy}>Cancelar e liberar assentos</button>
                    </div>
                  </>
                )}
              </article>
            );
          }) : (
            <p className="muted">
              {orderQuery || orderFilter !== 'all' || orderScreening !== 'all' || orderFrom || orderTo
                ? 'Nenhum pedido corresponde aos filtros.'
                : 'Nenhum pedido recente.'}
            </p>
          )}
        </div>
        {hasMoreAccounts(orders.length, ordersTotal) && (
          <div className="account-more">
            <span className="muted-sm">Mostrando {orders.length} de {ordersTotal} pedidos.</span>
            <button className="btn secondary" type="button" onClick={() => void loadMoreOrders()} disabled={loadingMoreOrders}>
              {loadingMoreOrders ? 'Carregando…' : 'Carregar mais'}
            </button>
          </div>
        )}
      </section>
      <section className="panel" id="admin-contas">
        <div className="eyebrow">Contas</div>
        <h2 id="admin-contas-title" tabIndex={-1}>Contas cadastradas</h2>
        <div className="admin-toolbar">
          <div className="field admin-search">
            <label htmlFor="account-search">Buscar conta</label>
            <input id="account-search" type="search" placeholder="Nome ou e-mail" value={accountQuery} onChange={(event) => setAccountQuery(event.target.value)} />
          </div>
          <div className="admin-filters" role="group" aria-label="Filtrar contas por papel">
            {ACCOUNT_FILTERS.map((option) => {
              const count = option.value === 'all'
                ? accountCounts.all
                : option.value === 'admin'
                  ? accountCounts.admin
                  : accountCounts.customer;
              return (
                <button
                  key={option.value}
                  type="button"
                  className={'chip' + (accountRoleFilter === option.value ? ' active' : '')}
                  aria-pressed={accountRoleFilter === option.value}
                  onClick={() => setAccountRoleFilter(option.value)}
                >
                  {option.label} ({count})
                </button>
              );
            })}
          </div>
          <div className="admin-sort">
            <label htmlFor="account-sort">Ordenar por</label>
            <select id="account-sort" value={accountSort} onChange={(event) => setAccountSort(event.target.value as AccountSort)}>
              {ACCOUNT_SORTS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <a
            className="btn secondary"
            href={accountListQuery({
              limit: ACCOUNT_PAGE_SIZE,
              offset: 0,
              query: accountQuery,
              role: accountRoleFilter,
              sort: accountSort,
              format: 'csv',
            })}
          >Exportar CSV</a>
        </div>
        {accountsLoaded ? (
          accounts.length ? (
            <ul className="account-list">
              {accounts.map((account) => (
                <li key={account.id}>
                  <span>
                    <b>{account.name}</b>
                    <small>{account.email}</small>
                  </span>
                  <span className="pill">{account.role === 'admin' ? 'EQUIPE' : 'CLIENTE'}</span>
                  <span
                    className={'session-badge' + (account.activeSessions ? ' online' : '')}
                    title={account.activeSessions + ' sessão(ões) ativa(s)'}
                  >
                    {account.activeSessions}
                  </span>
                  <span className="muted-sm account-date">{localDateTime(account.createdAt)}</span>
                  <span className="account-actions">
                    <button className="link-button account-action" type="button" onClick={() => void changeRole(account)} disabled={busy}>
                      {account.role === 'admin' ? 'Rebaixar' : 'Promover'}
                    </button>
                    <button className="link-button account-action" type="button" onClick={() => void revokeSessions(account)} disabled={busy}>
                      Encerrar sessões
                    </button>
                    <button className="link-button account-action" type="button" onClick={() => void removeAccount(account)} disabled={busy}>
                      Excluir
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">
              {accountQuery || accountRoleFilter !== 'all' ? 'Nenhuma conta corresponde à busca.' : 'Nenhuma conta cadastrada.'}
            </p>
          )
        ) : <p className="muted" role="status">Carregando contas…</p>}
        {accountsLoaded && hasMoreAccounts(accounts.length, accountsTotal) && (
          <div className="account-more">
            <span className="muted-sm">
              Mostrando {accounts.length} de {accountsTotal} contas.
            </span>
            <button className="btn secondary" type="button" onClick={() => void loadMoreAccounts()} disabled={loadingMore}>
              {loadingMore ? 'Carregando…' : 'Carregar mais'}
            </button>
          </div>
        )}
        {accountMessage && <p className="success" role="status">{accountMessage}</p>}
        <h2>Redefinir senha de uma conta</h2>
        <p className="muted muted-sm">
          Use quando o cliente perdeu a senha. As sessões dessa conta são encerradas e a ação fica registrada na auditoria.
        </p>
        <form onSubmit={resetPassword}>
          <div className="field">
            <label htmlFor="reset-email">E-mail da conta</label>
            <input id="reset-email" type="email" required maxLength={254} value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="reset-password">Nova senha</label>
            <input id="reset-password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" value={resetNewPassword} onChange={(event) => setResetNewPassword(event.target.value)} />
          </div>
          {resetMessage && <p className="success" role="status">{resetMessage}</p>}
          <button className="btn" type="submit" disabled={busy}>Redefinir senha</button>
        </form>
        <details className="admin-create">
          <summary>Criar conta de administrador</summary>
          <form onSubmit={createStaffAccount}>
            <div className="field">
              <label htmlFor="new-account-name">Nome</label>
              <input id="new-account-name" required minLength={3} maxLength={120} value={newAccountName} onChange={(event) => setNewAccountName(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="new-account-email">E-mail</label>
              <input id="new-account-email" type="email" required maxLength={254} autoComplete="off" value={newAccountEmail} onChange={(event) => setNewAccountEmail(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="new-account-password">Senha inicial</label>
              <input id="new-account-password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" value={newAccountPassword} onChange={(event) => setNewAccountPassword(event.target.value)} />
            </div>
            <button className="btn" type="submit" disabled={busy}>Criar conta</button>
          </form>
        </details>
        <div className="audit-block">
          <h3>Auditoria recente</h3>
          <p className="muted muted-sm">Ações da equipe sobre contas de usuários, da mais recente para a mais antiga.</p>
          {auditActions.length > 0 && (
            <div className="admin-filters" role="group" aria-label="Filtrar auditoria por ação">
              <button
                type="button"
                className={'chip' + (auditAction === 'all' ? ' active' : '')}
                aria-pressed={auditAction === 'all'}
                onClick={() => setAuditAction('all')}
              >
                Todas ({auditActions.reduce((sum, item) => sum + item.count, 0)})
              </button>
              {auditActions.map((item) => (
                <button
                  key={item.action}
                  type="button"
                  className={'chip' + (auditAction === item.action ? ' active' : '')}
                  aria-pressed={auditAction === item.action}
                  onClick={() => setAuditAction(item.action)}
                >
                  {auditActionLabel(item.action)} ({item.count})
                </button>
              ))}
            </div>
          )}
          <div className="period-filter">
            <label>
              De
              <input type="date" value={auditFrom} max={auditTo || undefined} onChange={(event) => setAuditFrom(event.target.value)} />
            </label>
            <label>
              Até
              <input type="date" value={auditTo} min={auditFrom || undefined} onChange={(event) => setAuditTo(event.target.value)} />
            </label>
            {(auditFrom || auditTo) && (
              <button className="link-button" type="button" onClick={() => { setAuditFrom(''); setAuditTo(''); }}>
                Limpar período
              </button>
            )}
            <a className="link-button" href={auditCsvQuery({ action: auditAction, from: auditFrom, to: auditTo })}>
              Exportar CSV
            </a>
          </div>
          {audit.length ? (
            <ul className="audit-list">
              {audit.map((entry) => (
                <li key={entry.id}>
                  <span>{auditActionLabel(entry.action)} · {entry.targetName} ({entry.targetEmail})</span>
                  <span className="muted-sm">{localDateTime(entry.createdAt)} · por {entry.actor}</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">{auditLoaded ? 'Nenhuma ação registrada ainda.' : 'Carregando auditoria…'}</p>}
          {auditLoaded && hasMoreAccounts(audit.length, auditTotal) && (
            <div className="account-more">
              <span className="muted-sm">Mostrando {audit.length} de {auditTotal} ações.</span>
              <button className="btn secondary" type="button" onClick={() => void loadMoreAudit()} disabled={loadingMoreAudit}>
                {loadingMoreAudit ? 'Carregando…' : 'Carregar mais'}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
