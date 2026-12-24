'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { rememberOrder } from '@/lib/shared/saved-orders';
import { track } from '@/lib/shared/track';

interface PublicOrder {
  id: string;
  title: string;
  startsAt: string;
  status: 'held' | 'paid' | 'expired' | 'cancelled';
  totalCents: number;
  expiresAt: string;
  paidAt: string | null;
  items: Array<{ seat: string; type: 'full' | 'half'; priceCents: number }>;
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

export default function OrderStatus({ id }: { id: string }) {
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewedRef = useRef<string | null>(null);

  async function copyCode() {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.id);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2_000);
    } catch {
      // Sem permissão de área de transferência: o código continua visível na tela.
    }
  }

  const refresh = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/pedidos/${encodeURIComponent(id)}`, { cache: 'no-store', signal });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Não foi possível localizar a reserva.');
      setOrder(result as PublicOrder);
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return;
      setError(reason instanceof Error ? reason.message : 'Não foi possível localizar a reserva.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    try {
      rememberOrder(localStorage, id);
    } catch {
      // A reserva continua acessível pelo código mesmo sem armazenamento local.
    }
  }, [id]);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  useEffect(() => {
    if (!order) return;
    const key = order.id + ':' + order.status;
    if (viewedRef.current === key) return;
    viewedRef.current = key;
    track('reservation_view', { status: order.status });
  }, [order]);

  if (loading && !order) return <div className="panel" role="status">Carregando a reserva…</div>;
  if (error && !order) return (
    <div className="panel">
      <p className="error" role="alert">{error}</p>
      <p className="muted">Confira se copiou o código inteiro (ele fica no topo da reserva).</p>
      <div className="session-actions mt-12">
        <button className="btn" type="button" onClick={() => void refresh()}>Tentar novamente</button>
        <Link className="btn secondary" href="/reserva">Minhas reservas</Link>
        <Link className="btn secondary" href="/">Ver programação</Link>
      </div>
    </div>
  );
  if (!order) return null;

  const state = {
    held: { title: 'Pré-reserva criada', message: `Pague na bilheteria até ${localDateTime(order.expiresAt)}. Este código ainda não é um ingresso.` },
    paid: { title: 'Pagamento confirmado na bilheteria', message: 'Apresente este código à equipe para retirar os ingressos. Este pedido não contém um ingresso digital.' },
    expired: { title: 'Prazo da pré-reserva encerrado', message: 'Os assentos foram liberados. Volte à programação para escolher novamente. Se a sessão é hoje, passe na bilheteria — não garantimos os mesmos assentos.' },
    cancelled: { title: 'Pré-reserva cancelada', message: 'Os assentos foram liberados.' },
  }[order.status];

  return (
    <div className="panel">
      <span className="pill">{order.status === 'paid' ? 'PAGO NA BILHETERIA' : 'PRÉ-RESERVA'}</span>
      <h1 className="order-title">{state.title}</h1>
      <p className="muted">
        Código: <b>{order.id}</b>{' '}
        <button type="button" className="link-button" onClick={() => void copyCode()}>
          {copied ? 'copiado!' : 'copiar'}
        </button>
        <span className="sr-only" role="status" aria-live="polite">{copied ? 'Código da reserva copiado' : ''}</span>
      </p>
      <p>{state.message}</p>
      <div className="ticket-list">
        {order.items.map((item) => (
          <div className="ticket-card" key={item.seat}>
            <span>Poltrona <b>{item.seat}</b></span>
            <span>{item.type === 'half' ? 'Meia-entrada' : 'Inteira'} · {money(item.priceCents)}</span>
          </div>
        ))}
      </div>
      <div className="summary"><b>Total</b><span className="price-line">{money(order.totalCents)}</span></div>
      <p className="muted">Sessão: {localDateTime(order.startsAt)}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="summary">
        {order.status === 'held' && (
          <button className="btn secondary" onClick={() => void refresh()} disabled={loading}>
            {loading ? 'Atualizando…' : 'Atualizar status'}
          </button>
        )}
        <Link className="btn" href="/">Voltar à programação</Link>
      </div>
    </div>
  );
}
