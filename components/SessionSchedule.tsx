'use client';

import { useEffect, useState } from 'react';
import { track } from '@/lib/shared/track';

interface Screening {
  id: string;
  title: string;
  startsAt: string;
  availableSeats: number;
}

function localDateKey(value: string): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));
}

function localDateLabel(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(new Date(value));
}

function localTime(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

export default function SessionSchedule({ initialScreenings }: { initialScreenings?: Screening[] }) {
  const [screenings, setScreenings] = useState<Screening[]>(initialScreenings ?? []);
  const [loading, setLoading] = useState(initialScreenings === undefined);
  const [unavailable, setUnavailable] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (attempt === 0 && initialScreenings !== undefined) return;
    const controller = new AbortController();

    fetch('/api/sessoes', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('schedule-unavailable');
        return response.json() as Promise<{ screenings: Screening[] }>;
      })
      .then((data) => setScreenings(data.screenings))
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return;
        setUnavailable(true);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });

    return () => controller.abort();
  }, [attempt]);

  if (loading) return <p className="muted" role="status">Carregando sessões…</p>;
  if (unavailable) {
    return (
      <div className="notice" role="status">
        <p>A programação está temporariamente indisponível. Tente novamente mais tarde.</p>
        <button className="btn secondary" type="button" onClick={() => { setLoading(true); setUnavailable(false); setAttempt((a) => a + 1); }}>
          Tentar novamente
        </button>
      </div>
    );
  }
  if (!screenings.length) return (
    <div className="notice" role="status">
      <p>Não há sessões futuras disponíveis no momento.</p>
      <button className="btn secondary" type="button" onClick={() => { setLoading(true); setAttempt((a) => a + 1); }}>Tentar novamente</button>
    </div>
  );

  const groups = new Map<string, Screening[]>();
  for (const screening of screenings) {
    const key = `${localDateKey(screening.startsAt)}|${screening.title}`;
    groups.set(key, [...(groups.get(key) ?? []), screening]);
  }

  return (
    <div className="sessions">
      {[...groups.entries()].map(([date, items]) => (
        <div className="session" key={date}>
          <div>
            <strong>{localDateLabel(items[0].startsAt)}</strong>
            <small>{items[0].title}</small>
          </div>
          <div className="session-actions">
            {items.map((screening) => (
              screening.availableSeats > 0 ? (
                <a
                  className={'btn session-btn' + (screening.availableSeats <= 10 ? ' low' : '')}
                  key={screening.id}
                  href={`/sessao/${screening.id}/assentos`}
                  onClick={() => track('screening_click', { screening_id: screening.id, available_seats: screening.availableSeats })}
                >
                  <span className="session-time">{localTime(screening.startsAt)}</span>
                  <span className="session-seats">
                    {screening.availableSeats <= 10 && 'Últimos lugares · '}
                    {screening.availableSeats} {screening.availableSeats === 1 ? 'lugar livre' : 'lugares livres'}
                  </span>
                </a>
              ) : (
                <a
                  className="btn"
                  key={screening.id}
                  href={`/sessao/${screening.id}/assentos`}
                  aria-disabled="true"
                  onClick={(event) => event.preventDefault()}
                >
                  Sessão lotada
                </a>
              )
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
