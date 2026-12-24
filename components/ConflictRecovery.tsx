'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

export interface RecoveryItem {
  seat: string;
  type: 'full' | 'half';
  halfConfirmed: boolean;
}

interface SeatMap {
  seats: Array<{ seat: string; available: boolean }>;
  halfTicketsRemaining: number;
}

interface Props {
  screeningId: string;
  items: RecoveryItem[];
  title: string;
  titlePlural: string;
  body: string;
  cta: string;
  onResolve: (items: RecoveryItem[]) => void;
  onCancel: () => void;
}

function rowLabel(seat: string) {
  return seat.match(/^[A-Z]+/i)?.[0] ?? seat;
}

function priceCents(item: RecoveryItem) {
  return item.type === 'half' ? 2_000 : 4_000;
}

export default function ConflictRecovery({ screeningId, items, title, titlePlural, body, cta, onResolve, onCancel }: Props) {
  const [map, setMap] = useState<SeatMap | null>(null);
  const [mapError, setMapError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [subs, setSubs] = useState<Record<string, RecoveryItem>>({});
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => { headingRef.current?.focus(); }, []);

  useEffect(() => {
    const controller = new AbortController();
    setMap(null);
    setMapError(false);
    fetch(`/api/sessoes/${encodeURIComponent(screeningId)}/assentos`, { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('map-unavailable');
        return response.json() as Promise<SeatMap>;
      })
      .then(setMap)
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name === 'AbortError') return;
        setMapError(true);
      });
    return () => controller.abort();
  }, [screeningId, attempt]);

  const computed = useMemo(() => {
    if (!map) return null;
    const bySeat = new Map(map.seats.map((s) => [s.seat, s.available]));
    const lost = items.filter((i) => bySeat.get(i.seat) !== true);
    const kept = items.filter((i) => bySeat.get(i.seat) === true);
    return { bySeat, lost, kept };
  }, [map, items]);

  const rows = useMemo(() => {
    const grouped = new Map<string, SeatMap['seats']>();
    for (const seat of map?.seats ?? []) {
      const row = rowLabel(seat.seat);
      grouped.set(row, [...(grouped.get(row) ?? []), seat]);
    }
    return [...grouped.entries()];
  }, [map]);

  const subList = Object.values(subs);
  const keptHalf = computed?.kept.filter((i) => i.type === 'half').length ?? 0;
  const canAddHalf = (seat: string) => {
    if (!map || !computed) return false;
    const othersHalf = subList.filter((i) => i.type === 'half' && i.seat !== seat).length;
    return keptHalf + othersHalf < map.halfTicketsRemaining;
  };

  function toggleSub(seat: string) {
    if (!computed) return;
    setSubs((prev) => {
      if (prev[seat]) { const next = { ...prev }; delete next[seat]; return next; }
      if (Object.keys(prev).length >= computed.lost.length) return prev;
      return { ...prev, [seat]: { seat, type: 'full', halfConfirmed: false } };
    });
  }

  function setSubType(seat: string, type: 'full' | 'half') {
    if (type === 'half' && !canAddHalf(seat)) return;
    setSubs((prev) => prev[seat] ? { ...prev, [seat]: { ...prev[seat], type, halfConfirmed: type === 'half' ? prev[seat].halfConfirmed : false } } : prev);
  }

  function setSubHalfConfirmed(seat: string, value: boolean) {
    setSubs((prev) => prev[seat] ? { ...prev, [seat]: { ...prev[seat], halfConfirmed: value } } : prev);
  }

  if (mapError) {
    return (
      <section className="panel" aria-labelledby="conflict-title">
        <h2 id="conflict-title" tabIndex={-1} ref={headingRef}>Não foi possível carregar o mapa atualizado</h2>
        <p className="error" role="alert">Sua seleção original foi mantida. Tente carregar o mapa de novo antes de reenviar.</p>
        <div className="session-actions mt-12">
          <button className="btn" type="button" onClick={() => setAttempt((a) => a + 1)}>Tentar carregar o mapa de novo</button>
          <button className="btn secondary" type="button" onClick={onCancel}>Voltar</button>
        </div>
      </section>
    );
  }

  if (!map || !computed) {
    return (
      <section className="panel" aria-labelledby="conflict-title">
        <h2 id="conflict-title" tabIndex={-1} ref={headingRef}>{title}</h2>
        <p className="muted" role="status">Carregando o mapa atualizado…</p>
      </section>
    );
  }

  const { bySeat, lost, kept } = computed;
  const lostCodes = lost.map((i) => i.seat).join(', ');
  const absentCodes = lost.filter((i) => !bySeat.has(i.seat)).map((i) => i.seat).join(', ');
  const finalItems = [...kept, ...subList];
  const totalCents = finalItems.reduce((sum, i) => sum + priceCents(i), 0);
  const invalidHalf = subList.some((i) => i.type === 'half' && !i.halfConfirmed);
  // rows calculado acima (mapa nulo durante o carregamento)

  return (
    <section className="panel" aria-labelledby="conflict-title">
      <h2 id="conflict-title" tabIndex={-1} ref={headingRef}>{lost.length === 1 ? title : titlePlural}</h2>
      <p>{body}</p>
      <div aria-live="polite">
        <p className="muted">Perdidos: {lostCodes || 'nenhum'}{absentCodes ? ` (fora do mapa: ${absentCodes})` : ''} · Mantidos: {kept.map((i) => i.seat).join(', ') || 'nenhum'} · Substitutos escolhidos: {subList.length} de {lost.length}</p>
      </div>
      <div className="seat-rows" role="group" aria-label="Mapa atualizado de assentos">
        {rows.map(([row, rowSeats]) => (
          <div className="seat-row" key={row} role="group" aria-label={`Fileira ${row}`} ref={(el) => { if (el) el.style.setProperty('--seat-count', String(rowSeats.length)); }}>
            {rowSeats.map(({ seat, available }) => {
              const isKept = kept.some((i) => i.seat === seat);
              const isLost = lost.some((i) => i.seat === seat);
              const isSub = Boolean(subs[seat]);
              const inMap = bySeat.has(seat);
              const label = !inMap ? `${seat} indisponível` : isKept ? `${seat} mantido` : isLost ? `${seat} reservado ou vendido` : isSub ? `${seat} substituto` : available ? `${seat} disponível` : `${seat} reservado ou vendido`;
              return (
                <button key={seat} type="button" className={`seat ${!available || isLost ? 'taken' : isKept || isSub ? 'selected' : ''}`} disabled={!available || isLost || isKept} aria-pressed={isKept || isSub} aria-label={label} onClick={() => toggleSub(seat)}>{seat}</button>
              );
            })}
          </div>
        ))}
      </div>
      {subList.length > 0 && (
        <div className="ticket-list">
          {subList.map((sub) => (
            <div className="ticket-card" key={sub.seat}>
              <span>Substituto {sub.seat}</span>
              <span className="choice" role="group" aria-label={'Tipo do substituto ' + sub.seat}>
                <button type="button" className={sub.type === 'full' ? 'active' : ''} aria-pressed={sub.type === 'full'} onClick={() => setSubType(sub.seat, 'full')}>Inteira · R$ 40</button>
                <button type="button" className={sub.type === 'half' ? 'active' : ''} aria-pressed={sub.type === 'half'} disabled={!canAddHalf(sub.seat)} onClick={() => setSubType(sub.seat, 'half')}>Meia · R$ 20</button>
              </span>
              {sub.type === 'half' && (
                <label className="consent-label w-full">
                  <input type="checkbox" checked={sub.halfConfirmed} onChange={(e) => setSubHalfConfirmed(sub.seat, e.target.checked)} />
                  Confirmo que tenho direito à meia-entrada e apresentarei documento comprobatório na compra presencial.
                </label>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="summary">
        <b>Total estimado</b>
        <span className="price-line">{(totalCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
      </div>
      <div className="session-actions mt-12">
        <button className="btn" type="button" disabled={finalItems.length === 0 || invalidHalf} onClick={() => onResolve(finalItems)}>{cta}</button>
        <button className="btn secondary" type="button" onClick={onCancel}>Voltar e revisar</button>
      </div>
    </section>
  );
}
