'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { track } from '@/lib/shared/track';
import { useRouter, useSearchParams } from 'next/navigation';

type Kind = 'full' | 'half';

interface SeatAvailability {
  halfTicketsRemaining: number;
  seats: Array<{ seat: string; available: boolean }>;
}

export default function TicketChooser({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const seats = Array.from(new Set(
    (params.get('assentos') || '').split(',').filter((seat) => /^[A-Z][A-Z0-9_-]{0,9}$/i.test(seat)),
  ));
  const [types, setTypes] = useState<Record<string, Kind>>({});
  const [halfProof, setHalfProof] = useState<Record<string, boolean>>({});
  const [modal, setModal] = useState(false);
  const [error, setError] = useState('');
  const [available, setAvailable] = useState<Set<string>>(new Set());
  const [halfRemaining, setHalfRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (modal) closeRef.current?.focus();
    else triggerRef.current?.focus();
  }, [modal]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/sessoes/${encodeURIComponent(id)}/assentos`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message ?? 'Não foi possível validar os assentos.');
        return data as SeatAvailability;
      })
      .then((data) => {
        setAvailable(new Set(data.seats.filter((seat) => seat.available).map((seat) => seat.seat)));
        setHalfRemaining(data.halfTicketsRemaining);
        if (seats.some((seat) => !data.seats.some((item) => item.seat === seat && item.available))) {
          setError('Um ou mais assentos foram reservados durante sua escolha. Volte e escolha outros.');
        }
      })
      .catch(async (reason: unknown) => {
        if (reason instanceof Error && reason.name === 'AbortError') return;
        // Uma falha pontual de conexão não deve bloquear a compra: tenta uma vez mais.
        try {
          const retry = await fetch(`/api/sessoes/${encodeURIComponent(id)}/assentos`, { cache: 'no-store' });
          const data = (await retry.json()) as SeatAvailability;
          if (!retry.ok) throw new Error('retry-failed');
          setAvailable(new Set(data.seats.filter((seat) => seat.available).map((seat) => seat.seat)));
          setHalfRemaining(data.halfTicketsRemaining);
          return;
        } catch {
          // mantém a mensagem original abaixo
        }
        setError(reason instanceof Error ? reason.message : 'Não foi possível validar os assentos.');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [id, seats.join(',')]);

  const total = useMemo(
    () => seats.reduce((sum, seat) => sum + (types[seat] === 'half' ? 20 : 40), 0),
    [seats, types],
  );
  const chosenHalfCount = Object.values(types).filter((type) => type === 'half').length;

  function choose(seat: string, kind: Kind) {
    setTypes((previous) => ({ ...previous, [seat]: kind }));
    if (kind === 'full') setHalfProof((previous) => ({ ...previous, [seat]: false }));
    setError('');
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      setModal(false);
      return;
    }
    if (event.key !== 'Tab' || !dialogRef.current) return;

    const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function continueNext() {
    if (!seats.length) {
      setError('Nenhum assento foi informado. Volte e escolha seus lugares.');
      return;
    }
    if (loading || error || seats.some((seat) => !available.has(seat))) {
      setError('Atualize a disponibilidade dos assentos antes de continuar.');
      return;
    }
    const invalid = seats.filter((seat) => types[seat] === 'half' && !halfProof[seat]);
    if (invalid.length) {
      setError(`Confirme a elegibilidade à meia-entrada para: ${invalid.join(', ')}.`);
      return;
    }

    const payload = encodeURIComponent(JSON.stringify(seats.map((seat) => ({
      seat,
      type: types[seat] || 'full',
      halfConfirmed: !!halfProof[seat],
    }))));
    track('tickets_continue', { screening_id: id, seat_count: seats.length, half_count: chosenHalfCount, total_cents: total * 100 });
    router.push(`/sessao/${id}/checkout?itens=${payload}`);
  }

  return (
    <>
      <div className="panel">
        <p className="muted mt-0">
          Escolha o tipo de ingresso de cada assento. A meia-entrada depende de comprovação presencial e da cota disponível.
        </p>
        {loading ? <p className="muted" role="status">Conferindo a disponibilidade…</p> : null}
        {!seats.length && (
          <div className="notice">
            <p className="mt-0">Nenhum assento foi escolhido para esta sessão.</p>
            <Link className="btn" href={`/sessao/${id}/assentos`}>Escolher assentos</Link>
          </div>
        )}
        <div className="ticket-list">
          {seats.map((seat) => {
            // Sem escolha explícita o pedido usa inteira; a tela mostra o mesmo padrão.
            const kind: Kind = types[seat] ?? 'full';
            const canChooseHalf = kind === 'half' || chosenHalfCount < halfRemaining;
            return (
              <div className={`ticket-card ticket-choice ${types[seat] ? 'selected' : ''}`} key={seat}>
                <div>
                  <h2 className="ticket-title">Poltrona {seat}</h2>
                  <p>
                    {kind === 'half'
                      ? 'Meia-entrada · a documentação será conferida na bilheteria.'
                      : 'Ingresso inteira.'}
                  </p>
                </div>
                <div className="choice" role="group" aria-label={'Categoria do ingresso · poltrona ' + seat}>
                  <button
                    type="button"
                    aria-pressed={kind === 'full'}
                    className={kind === 'full' ? 'active' : ''}
                    onClick={() => choose(seat, 'full')}
                    disabled={loading || !available.has(seat)}
                  >Inteira · R$ 40</button>
                  <button
                    type="button"
                    aria-pressed={kind === 'half'}
                    className={kind === 'half' ? 'active' : ''}
                    onClick={() => choose(seat, 'half')}
                    disabled={loading || !available.has(seat) || !canChooseHalf}
                  >Meia · R$ 20</button>
                </div>
                {types[seat] === 'half' && (
                  <div className="w-full">
                    <button
                      className="link-button"
                      onClick={(event) => {
                        triggerRef.current = event.currentTarget;
                        setModal(true);
                      }}
                    >Consultar condições da meia-entrada</button>
                    <label className="consent-label mt-12">
                      <input
                        type="checkbox"
                        checked={!!halfProof[seat]}
                        onChange={(event) => setHalfProof((previous) => ({ ...previous, [seat]: event.target.checked }))}
                      />
                      Confirmo que tenho direito à meia-entrada e apresentarei documento comprobatório na compra presencial.
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {halfRemaining === 0 && !loading && (
          <p className="muted">A cota de meia-entrada desta sessão foi atingida.</p>
        )}
        <div className="notice mt-18">
          A cota federal de meia-entrada é limitada a 40% dos ingressos disponíveis por evento. A documentação será conferida na bilheteria antes da confirmação do pagamento.
        </div>
        {seats.length > 0 && (
          <div className="summary">
            <div>
              <span className="muted">Total estimado</span>
              <div className="price-line">{total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
              <small className="muted">Meias disponíveis: {loading ? '…' : halfRemaining}</small>
            </div>
            <button className="btn" onClick={continueNext} disabled={loading || !!error || !seats.length}>
              Continuar <span>→</span>
            </button>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      {modal && (
        <div className="modal-backdrop" role="presentation" onClick={() => setModal(false)}>
          <div
            className="modal"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="half-title"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={handleDialogKeyDown}
          >
            <div className="eyebrow">Informação importante</div>
            <h2 id="half-title">Quem pode ter direito à meia-entrada?</h2>
            <p className="muted">A comprovação exigida varia conforme a categoria e a legislação aplicável.</p>
            <ul>
              <li><b>Estudantes:</b> CIE válida e emitida conforme os requisitos legais.</li>
              <li><b>Pessoas idosas:</b> pessoas com 60 anos ou mais, com documento oficial de identificação.</li>
              <li><b>Pessoas com deficiência:</b> documentação prevista na regulamentação; acompanhante também pode ter direito quando necessário.</li>
              <li><b>Jovens de baixa renda:</b> de 15 a 29 anos, com renda familiar mensal de até dois salários mínimos e CadÚnico atualizado nos últimos 24 meses, mediante ID Jovem válida. Não é necessário estar estudando.</li>
            </ul>
            <div className="notice">A autodeclaração não substitui a conferência da documentação na bilheteria.</div>
            <p className="fineprint">
              <a className="link-button" href="https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/lei/l12933.htm" target="_blank" rel="noreferrer">Lei Federal nº 12.933/2013 ↗</a><br />
              <a className="link-button" href="https://www.gov.br/pt-br/servicos/obter-a-carteira-de-identidade-jovem" target="_blank" rel="noreferrer">Requisitos oficiais da ID Jovem ↗</a>
            </p>
            <div className="modal-actions">
              <button className="btn secondary" ref={closeRef} onClick={() => setModal(false)}>Fechar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
