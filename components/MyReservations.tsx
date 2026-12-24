'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { clearSavedOrders, forgetOrder, mergeSavedOrders, readSavedOrders, type SavedOrderEntry } from '@/lib/shared/saved-orders';
import { ORDER_STATUS_LABELS, ORDER_STATUS_OPTIONS, statusCounts } from '@/lib/shared/order-status';
import { hasMoreAccounts, mergePage, userOrdersQuery } from '@/lib/shared/pagination';

const ACCOUNT_ORDERS_PAGE = 10;

interface SavedOrder {
  id: string;
  title: string;
  status: 'held' | 'paid' | 'expired' | 'cancelled';
  totalCents: number;
  startsAt: string;
}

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

export default function MyReservations() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [savedEntries, setSavedEntries] = useState<SavedOrderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [accountName, setAccountName] = useState<string | null>(null);
  const [accountOrders, setAccountOrders] = useState<SavedOrder[]>([]);
  const [accountTotal, setAccountTotal] = useState(0);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [accountFilter, setAccountFilter] = useState('all');
  const [accountCounts, setAccountCounts] = useState<Record<string, number> | null>(null);
  const accountRequest = useRef(0);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [accountError, setAccountError] = useState('');

  const load = useCallback(async (signal?: AbortSignal) => {
    const ids = readSavedOrders(localStorage);
    const results = await Promise.allSettled(ids.map(async (id) => {
      const response = await fetch('/api/pedidos/' + encodeURIComponent(id), { cache: 'no-store', signal });
      if (!response.ok) throw new Error('missing');
      return { id, ...(await response.json()) } as SavedOrder;
    }));
    if (signal?.aborted) return;
    // Consultas que falharam continuam visíveis como "não encontrada" para o cliente remover.
    setSavedEntries(mergeSavedOrders(ids, results));
    setLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const loadAccountOrders = useCallback(async (offset = 0) => {
    const requestId = ++accountRequest.current;
    try {
      const response = await fetch(
        userOrdersQuery({ limit: ACCOUNT_ORDERS_PAGE, offset, status: accountFilter }),
        { cache: 'no-store' },
      );
      if (!response.ok) return;
      const result = (await response.json()) as {
        orders: SavedOrder[];
        total: number;
        counts: Record<string, number>;
      };
      if (requestId !== accountRequest.current) return; // resposta de um filtro antigo
      setAccountOrders((previous) => (offset === 0 ? result.orders : mergePage(previous, result.orders)));
      setAccountTotal(result.total);
      setAccountCounts(result.counts);
    } catch {
      // A conta é opcional: a consulta por código continua funcionando.
    }
  }, [accountFilter]);

  // Descobre a conta logada e, com ela, carrega as reservas (filtro aplicado no servidor).
  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: { user: { name: string } | null }) => {
        if (active && data.user) setAccountName(data.user.name);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!accountName) return;
    void loadAccountOrders();
  }, [accountName, loadAccountOrders]);

  function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = code.trim().split('/').filter(Boolean).pop() ?? '';
    if (!/^[0-9a-f-]{36}$/i.test(value)) {
      setError('Informe o código da reserva (UUID) ou o link completo recebido.');
      return;
    }
    router.push('/reserva/' + encodeURIComponent(value));
  }

  function remove(id: string) {
    forgetOrder(localStorage, id);
    setSavedEntries((previous) => previous.filter((entry) => entry.id !== id));
  }

  function clearAll() {
    if (!window.confirm('Limpar todas as reservas salvas deste aparelho?')) return;
    clearSavedOrders(localStorage);
    setSavedEntries([]);
  }

  async function loadMoreAccountOrders() {
    setLoadingAccount(true);
    try {
      await loadAccountOrders(accountOrders.length);
    } finally {
      setLoadingAccount(false);
    }
  }

  async function cancelAccountOrder(order: SavedOrder) {
    if (!window.confirm(`Cancelar a pré-reserva de ${order.title}? Os assentos serão liberados.`)) return;
    setCancelling(order.id);
    setAccountError('');
    try {
      const response = await fetch('/api/minhas-reservas/' + encodeURIComponent(order.id), { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Não foi possível cancelar agora. Confira o status em Minhas reservas antes de tentar de novo.');
      // Sob o filtro "Ativas" a reserva cancelada deixa de pertencer à lista.
      setAccountOrders((previous) => (accountFilter === 'held'
        ? previous.filter((item) => item.id !== order.id)
        : previous.map((item) => (item.id === order.id ? { ...item, status: 'cancelled' } : item))));
      setAccountCounts((previous) => previous && {
        ...previous,
        held: Math.max((previous.held ?? 1) - 1, 0),
        cancelled: (previous.cancelled ?? 0) + 1,
      });
    } catch (reason) {
      setAccountError(reason instanceof Error ? reason.message : 'Não foi possível cancelar agora. Confira o status em Minhas reservas antes de tentar de novo.');
    } finally {
      setCancelling(null);
    }
  }

  return (
    <div className="panel">
      <h2 className="mt-0">Consultar reserva</h2>
      <form onSubmit={open} className="reserve-lookup">
        <input
          aria-label="Código da reserva"
          placeholder="Cole aqui o código ou o link da reserva"
          value={code}
          onChange={(event) => { setCode(event.target.value); setError(''); }}
        />
        <button className="btn" type="submit">Abrir reserva</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}

      {accountName && (
        <>
          <h2>Da sua conta · {accountName}</h2>
          {(accountOrders.length > 0 || accountFilter !== 'all') && (
            <div className="admin-filters" role="group" aria-label="Filtrar reservas da conta por status">
              {ORDER_STATUS_OPTIONS.map((option) => {
                // Contagens do servidor (todas as reservas); antes da resposta, as carregadas.
                const counts = accountCounts ?? statusCounts(accountOrders);
                const total = option.value === 'all' ? counts.all ?? accountOrders.length : counts[option.value] ?? 0;
                return (
                  <button
                    key={option.value}
                    type="button"
                    className={'chip' + (accountFilter === option.value ? ' active' : '')}
                    aria-pressed={accountFilter === option.value}
                    onClick={() => setAccountFilter(option.value)}
                  >
                    {option.label} ({total})
                  </button>
                );
              })}
            </div>
          )}
          {accountError && (
            <div>
              <p className="error" role="alert">{accountError}</p>
              <div className="session-actions mt-12">
                <button className="btn secondary" type="button" onClick={() => void loadAccountOrders()}>Tentar novamente</button>
              </div>
            </div>
          )}
          {accountOrders.length ? (
            <div className="ticket-list">
              {accountOrders.map((order) => (
                <div className="ticket-card" key={order.id}>
                  <div>
                    <h3>{order.title}</h3>
                    <p>{localDateTime(order.startsAt)} · {money(order.totalCents)}</p>
                    <p className={order.status === 'held' ? 'muted' : order.status === 'paid' ? 'success' : 'error'}>
                      {ORDER_STATUS_LABELS[order.status] ?? order.status}
                    </p>
                  </div>
                  <div className="choice">
                    <Link className="btn secondary" href={'/reserva/' + order.id}>Abrir</Link>
                    {order.status === 'held' && (
                      <button
                        className="link-button"
                        type="button"
                        onClick={() => void cancelAccountOrder(order)}
                        disabled={cancelling === order.id}
                      >
                        {cancelling === order.id ? 'Cancelando…' : 'Cancelar'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">
              {accountFilter === 'all' ? 'Nenhuma reserva na sua conta ainda.' : 'Nenhuma reserva com esse status.'}
            </p>
          )}
          {hasMoreAccounts(accountOrders.length, accountTotal) && (
            <div className="account-more">
              <span className="muted-sm">Mostrando {accountOrders.length} de {accountTotal} reservas.</span>
              <button className="btn secondary" type="button" onClick={() => void loadMoreAccountOrders()} disabled={loadingAccount}>
                {loadingAccount ? 'Carregando…' : 'Carregar mais'}
              </button>
            </div>
          )}
        </>
      )}

      <div className="saved-heading">
        <h2 className="mt-0">Salvas neste aparelho {savedEntries.length > 0 && <small className="muted">({savedEntries.length})</small>}</h2>
        {savedEntries.length > 0 && (
          <button className="link-button" type="button" onClick={clearAll}>Limpar lista</button>
        )}
      </div>
      <p className="muted muted-sm">
        As reservas abertas neste navegador aparecem aqui. Elas ficam só neste aparelho; guarde o código para consultar em outro.
      </p>
      {loading ? (
        <p className="muted" role="status">Carregando reservas…</p>
      ) : savedEntries.length ? (
        <div className="ticket-list">
          {savedEntries.map((entry) => entry.order ? (
            <div className="ticket-card" key={entry.id}>
              <div>
                <h3>{entry.order.title}</h3>
                <p>{localDateTime(entry.order.startsAt)} · {money(entry.order.totalCents)}</p>
                <p className={entry.order.status === 'held' ? 'muted' : entry.order.status === 'paid' ? 'success' : 'error'}>
                  {ORDER_STATUS_LABELS[entry.order.status] ?? entry.order.status}
                </p>
              </div>
              <div className="choice">
                <Link className="btn secondary" href={'/reserva/' + entry.id}>Abrir</Link>
                <button className="link-button" type="button" onClick={() => remove(entry.id)}>Remover</button>
              </div>
            </div>
          ) : (
            <div className="ticket-card" key={entry.id}>
              <div>
                <h3>Reserva não encontrada</h3>
                <p>{entry.id}</p>
                <p className="error">Reserva não encontrada. Confira se o código/link está completo; logado, veja Minhas reservas da conta. Se a sessão é hoje, a bilheteria pode ajudar presencialmente.</p>
              </div>
              <div className="choice">
                <button className="link-button" type="button" onClick={() => remove(entry.id)}>Remover</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted">Nenhuma reserva salva ainda.</p>
      )}
    </div>
  );
}
