'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import CinemaCelebration from '@/components/CinemaCelebration';
import { prefillBuyerFields, type AccountContact, type BuyerFields } from '@/lib/shared/buyer-prefill';
import { formatPhone } from '@/lib/shared/rules';
import { track } from '@/lib/shared/track';
import ConflictRecovery from '@/components/ConflictRecovery';

// M8 (P1-8 §12, gated na Fatia 2): texto do painel de recuperação de conflito — usar só quando
// a recuperação de conflito entrar; ajustar concordância (1/N assentos) na integração com UX.
export const CONFLICT_RECOVERY_TITLE = 'Um assento foi reservado por outra pessoa';
export const CONFLICT_RECOVERY_BODY = 'Atualizamos o mapa: seus outros assentos continuam marcados. Escolha substitutos e reserve de novo — nada é cobrado até concluir.';
export const CONFLICT_RECOVERY_CTA = 'Escolher substitutos';

type Item = { seat: string; type: 'full' | 'half'; halfConfirmed: boolean };

function money(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function localDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value));
}

const ERROR_CODES = [
  'INVALID_REQUEST', 'INVALID_SEATS', 'SEATS_UNAVAILABLE', 'HALF_QUOTA_EXCEEDED',
  'SALES_CLOSED', 'RESERVATION_EXPIRED', 'RATE_LIMITED', 'APP_NOT_CONFIGURED', 'NETWORK', 'UNKNOWN',
] as const;

function errorCodeOf(value: unknown): (typeof ERROR_CODES)[number] {
  return typeof value === 'string' && (ERROR_CODES as readonly string[]).includes(value)
    ? (value as (typeof ERROR_CODES)[number])
    : 'UNKNOWN';
}

function readItems(value: string | null): Item[] {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.filter((entry): entry is Item => {
      if (!entry || typeof entry !== 'object') return false;
      const item = entry as Partial<Item>;
      if (typeof item.seat !== 'string' || !/^[A-Z][A-Z0-9_-]{0,9}$/i.test(item.seat)) return false;
      if (seen.has(item.seat) || (item.type !== 'full' && item.type !== 'half')) return false;
      if (item.type === 'half' && item.halfConfirmed !== true) return false;
      seen.add(item.seat);
      return true;
    });
  } catch {
    return [];
  }
}

export default function CheckoutForm({ id, title, startsAt }: { id: string; title: string; startsAt: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [items, setItems] = useState<Item[]>(() => readItems(params.get('itens')));
  const [buyer, setBuyer] = useState<BuyerFields>({ name: '', phone: '', email: '' });
  const [dataNoticeAccepted, setDataNoticeAccepted] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [celebration, setCelebration] = useState<string | null>(null);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [errorAction, setErrorAction] = useState<{ href: string; label: string } | null>(null);
  const idempotencyKey = useRef<string | null>(null);

  // Completa o formulário com os dados da conta logada; o que o cliente digitar tem prioridade.
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal })
      .then((response) => response.json())
      .then((data: { user: AccountContact | null }) => {
        const user = data.user;
        if (user) setBuyer((current) => prefillBuyerFields(current, user));
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const totalCents = useMemo(
    () => items.reduce((sum, item) => sum + (item.type === 'half' ? 2_000 : 4_000), 0),
    [items],
  );

  async function sendOrder(orderItems: Item[]) {
    const orderTotalCents = orderItems.reduce((sum, item) => sum + (item.type === 'half' ? 2_000 : 4_000), 0);
    setBusy(true);
    idempotencyKey.current ??= crypto.randomUUID();
    track('checkout_submit', { screening_id: id, seat_count: orderItems.length, total_cents: orderTotalCents });
    try {
      const response = await fetch('/api/pedidos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey.current,
        },
        body: JSON.stringify({
          screeningId: id,
          seats: orderItems,
          buyer,
          dataNoticeAccepted,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        const code = typeof result.error === 'string' ? result.error : typeof result.code === 'string' ? result.code : '';
        track('reservation_error', { screening_id: id, error_code: errorCodeOf(code) });
        if (code === 'SEATS_UNAVAILABLE' || code === 'INVALID_SEATS') {
          // 409 enriquecido (P1-8): o mapa novo é a autoridade (D6) — o painel busca o GET canônico.
          setRecoveryOpen(true);
          return;
        }
        if (code === 'SALES_CLOSED') {
          setError('As reservas online encerraram para esta sessão.');
          setErrorAction({ href: '/', label: 'Voltar à programação' });
          return;
        }
        if (code === 'RESERVATION_EXPIRED') {
          setError('Esta pré-reserva expirou. Inicie uma nova reserva.');
          setErrorAction({ href: `/sessao/${id}/assentos`, label: 'Voltar ao mapa da sessão' });
          return;
        }
        if (code === 'IDEMPOTENCY_CONFLICT') {
          setError('Sua solicitação anterior pode já ter sido concluída. Não use estes dados de novo.');
          setErrorAction({ href: '/reserva', label: 'Ver minhas reservas' });
          return;
        }
        if (code === 'RATE_LIMITED') {
          setError('Muitas tentativas. Aguarde alguns minutos e tente de novo.');
          return;
        }
        setError(result.message ?? 'Não foi possível criar a pré-reserva.');
        return;
      }
      track('reservation_created', { screening_id: id, total_cents: orderTotalCents });
      setCelebration(result.id);
    } catch {
      track('reservation_error', { screening_id: id, error_code: 'NETWORK' });
      setError('Falha de conexão. Tente novamente; sua solicitação pode ser repetida com segurança.');
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setErrorAction(null);
    if (!items.length) {
      setError('Não encontramos assentos válidos. Volte e escolha seus lugares.');
      return;
    }
    idempotencyKey.current ??= crypto.randomUUID();
    await sendOrder(items);
  }

  function resolveRecovery(newItems: Item[]) {
    if (JSON.stringify(newItems) !== JSON.stringify(items)) {
      idempotencyKey.current = crypto.randomUUID();
    }
    setItems(newItems);
    setRecoveryOpen(false);
    void sendOrder(newItems);
  }

  if (celebration) {
    return <CinemaCelebration title={title} onDone={() => router.push('/reserva/' + celebration)} />;
  }

  return (
    <form className="panel" onSubmit={submit}>
      <div className="eyebrow">Resumo da pré-reserva</div>
      <h2 className="panel-title">{title}</h2>
      <p className="muted">{localDateTime(startsAt)} · Sala única</p>
      {!items.length ? (
        <p className="error" role="alert">Não encontramos assentos válidos. Volte e escolha seus lugares.</p>
      ) : (
        <div className="ticket-list">
          {items.map((item) => (
            <div className="ticket-card" key={item.seat}>
              <span>Poltrona <b>{item.seat}</b></span>
              <span>{item.type === 'half' ? 'Meia-entrada' : 'Inteira'} · {money(item.type === 'half' ? 2_000 : 4_000)}</span>
            </div>
          ))}
        </div>
      )}
      {recoveryOpen && (
        <ConflictRecovery
          screeningId={id}
          items={items}
          title={CONFLICT_RECOVERY_TITLE}
          titlePlural="Assentos foram reservados por outra pessoa"
          body={CONFLICT_RECOVERY_BODY}
          cta={CONFLICT_RECOVERY_CTA}
          onResolve={resolveRecovery}
          onCancel={() => setRecoveryOpen(false)}
        />
      )}
      <div className="summary">
        <b>Total estimado</b>
        <span className="price-line">{money(totalCents)}</span>
      </div>
      <h3 className="checkout-section-title">Dados para identificar a reserva</h3>
      <div className="field">
        <label htmlFor="name">Nome completo *</label>
        <input id="name" name="name" autoComplete="name" maxLength={120} required value={buyer.name} onChange={(event) => setBuyer((current) => ({ ...current, name: event.target.value }))} placeholder="Seu nome" />
      </div>
      <div className="field">
        <label htmlFor="phone">Celular com DDD *</label>
        <input id="phone" name="phone" autoComplete="tel" required value={buyer.phone} onChange={(event) => setBuyer((current) => ({ ...current, phone: formatPhone(event.target.value) }))} placeholder="(14) 99999-9999" inputMode="tel" type="tel" minLength={10} maxLength={20} />
      </div>
      <div className="field">
        <label htmlFor="email">E-mail (opcional)</label>
        <input id="email" name="email" autoComplete="email" maxLength={254} value={buyer.email} onChange={(event) => setBuyer((current) => ({ ...current, email: event.target.value }))} placeholder="voce@email.com" type="email" />
      </div>
      <label className="consent-label">
        <input
          type="checkbox"
          required
          checked={dataNoticeAccepted}
          onChange={(event) => setDataNoticeAccepted(event.target.checked)}
        />
        Entendi que nome e telefone serão armazenados para criar e localizar esta pré-reserva; o e-mail é opcional. Um hash temporário da origem da conexão é usado para limitar abusos e registros com mais de 24 horas são limpos em solicitações posteriores. Não informe dados de cartão ou Pix.
      </label>
      <h3>Pagamento</h3>
      <div className="notice">
        Pagamento somente presencial na bilheteria. Esta página não processa Pix nem cartão e a pré-reserva não é um ingresso. Pague em até 15 minutos; depois desse prazo, os assentos voltam a ficar disponíveis.
      </div>
      {error && (
        <>
          <p className="error" role="alert">{error}</p>
          {errorAction && <p><Link className="link-button" href={errorAction.href}>{errorAction.label}</Link></p>}
        </>
      )}
      <div className="summary">
        <Link className="btn secondary" href={`/sessao/${id}/ingressos?assentos=${encodeURIComponent(items.map((item) => item.seat).join(','))}`}>Voltar</Link>
        <button className="btn" type="submit" disabled={busy || !items.length}>
          {busy ? 'Criando pré-reserva…' : 'Reservar por 15 minutos · ' + money(totalCents)}
        </button>
      </div>
    </form>
  );
}
