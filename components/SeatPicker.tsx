'use client';

import { useEffect, useMemo, useState } from 'react';
import { track } from '@/lib/shared/track';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { compareSeatCodes, sortSeatCodes } from '@/lib/shared/rules';

interface SeatAvailability {
  seats: Array<{ seat: string; available: boolean }>;
}

function rowLabel(seat: string) {
  return seat.match(/^[A-Z]+/i)?.[0] ?? seat;
}

export default function SeatPicker({ id }: { id: string }) {
  const router = useRouter();
  const [seats, setSeats] = useState<SeatAvailability['seats']>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [limitHit, setLimitHit] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setReady(false);
    setError('');

    fetch(`/api/sessoes/${encodeURIComponent(id)}/assentos`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message ?? 'Não foi possível carregar os assentos.');
        return data as SeatAvailability;
      })
      .then((data) => {
        setSeats(data.seats);
        setSelected([]);
        if (!data.seats.length) setError('Esta sessão ainda não tem um mapa de assentos cadastrado.');
        setReady(true);
      })
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name === 'AbortError') return;
        setError(reason instanceof Error ? reason.message : 'Não foi possível carregar os assentos.');
        setReady(true);
      });

    return () => controller.abort();
  }, [id, attempt]);

  const available = useMemo(
    () => new Set(seats.filter((seat) => seat.available).map((seat) => seat.seat)),
    [seats],
  );
  const rows = useMemo(() => {
    const grouped = new Map<string, SeatAvailability['seats']>();
    for (const seat of seats) {
      const row = rowLabel(seat.seat);
      grouped.set(row, [...(grouped.get(row) ?? []), seat]);
    }
    // Ordem natural (A1, A2, … A10): é também a ordem de tabulação por teclado.
    for (const [row, list] of grouped) {
      grouped.set(row, sortSeatCodes(list));
    }
    return [...grouped.entries()];
  }, [seats]);
  const sorted = useMemo(
    () => [...selected].sort(compareSeatCodes),
    [selected],
  );

  const MAX_SEATS = 10;

  function toggle(seat: string) {
    if (!available.has(seat)) return;
    if (!selected.includes(seat) && selected.length >= MAX_SEATS) { setLimitHit(true); return; }
    setLimitHit(false);
    setSelected((previous) => previous.includes(seat)
      ? previous.filter((item) => item !== seat)
      : [...previous, seat]);
    track('seat_select', { screening_id: id, seat_count: selected.includes(seat) ? selected.length - 1 : selected.length + 1 });
  }

  function next() {
    if (!selected.length) return;
    track('seats_continue', { screening_id: id, seat_count: selected.length });
    router.push(`/sessao/${id}/ingressos?assentos=${encodeURIComponent(sorted.join(','))}`);
  }

  return (
    <div className="panel">
      <div className="screen">TELA</div>
      <p className="muted seat-hint">
        Toque nas poltronas verdes para selecionar. O dourado indica sua escolha.
      </p>
      {!ready ? (
        <p className="muted" role="status">Carregando mapa da sala…</p>
      ) : (
        <div className="seat-rows" role="group" aria-label="Mapa de assentos">
          {rows.map(([row, rowSeats]) => (
            <div
              className="seat-row"
              key={row}
              role="group"
              aria-label={`Fileira ${row}`}
              ref={(element) => { if (element) element.style.setProperty('--seat-count', String(rowSeats.length)); }}
            >
              {rowSeats.map(({ seat }) => {
                const isAvailable = available.has(seat);
                const isSelected = selected.includes(seat);
                return (
                  <button
                    type="button"
                    key={seat}
                    className={`seat ${!isAvailable ? 'taken' : isSelected ? 'selected' : ''}`}
                    disabled={!isAvailable}
                    aria-pressed={isSelected}
                    aria-label={`Assento ${seat}${!isAvailable ? ' reservado ou vendido' : isSelected ? ' selecionado' : ' disponível'}`}
                    onClick={() => toggle(seat)}
                  >
                    {seat}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
      {error && (
        <>
          <p className="error" role="alert">{error}</p>
          {!seats.length && (
            <div className="session-actions mt-12">
              <button className="btn" type="button" onClick={() => setAttempt((a) => a + 1)}>Tentar novamente</button>
              <Link className="btn secondary" href="/">Ver programação</Link>
            </div>
          )}
        </>
      )}
      <div className="legend">
        <span><i className="dot" />Disponível</span>
        <span><i className="dot sel" />Selecionado</span>
        <span><i className="dot taken" />Reservado ou vendido</span>
      </div>
      <div className="summary seat-summary">
        <div aria-live="polite">
          <span className="muted">Lugares selecionados</span>
          <div className="selected-seats">{sorted.length ? sorted.join(', ') : 'Nenhum'}</div>
          <small className={sorted.length >= MAX_SEATS ? 'error' : 'muted'}>
            {sorted.length >= MAX_SEATS
              ? 'Limite de 10 assentos por reserva atingido.'
              : sorted.length + ' de ' + MAX_SEATS + ' assentos'}
          </small>
        </div>
        <button className="btn" disabled={!ready || !!error || !selected.length} onClick={next}>
          Continuar com {sorted.length || ''} {sorted.length === 1 ? 'assento' : 'assentos'} <span>→</span>
        </button>
      </div>
      {limitHit && <p className="error" role="status">Limite de 10 assentos. Remova um para escolher outro.</p>}
      <p className="muted seat-fineprint">
        Os assentos são carregados do mapa cadastrado para a sala. A pré-reserva permanece ativa por 15 minutos e precisa ser paga na bilheteria.
      </p>
    </div>
  );
}
