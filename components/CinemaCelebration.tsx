'use client';

import { useEffect } from 'react';
import MoviePoster from '@/components/MoviePoster';

/** Animação de confirmação da reserva: tema do cartaz + easter eggs. */
export default function CinemaCelebration({ title, onDone }: { title: string; onDone: () => void }) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    const timer = window.setTimeout(onDone, 2_800);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="celebration" role="status" aria-live="polite" aria-label="Pré-reserva confirmada">
      <div className="curtain curtain-left" aria-hidden="true" />
      <div className="curtain curtain-right" aria-hidden="true" />
      <div className="celebration-stage">
        <div className="celebration-poster">
          <MoviePoster title={title} subtitle="Pré-reserva confirmada" />
        </div>
        <p className="celebration-message">Pague na bilheteria em até 15 minutos 🎟️</p>
        <div className="celebration-eggs" aria-hidden="true">
          <span className="egg popcorn">🍿</span>
          <span className="egg star star-1">★</span>
          <span className="egg star star-2">★</span>
          <span className="egg star star-3">★</span>
          <span className="egg reel">🎞️</span>
          <span className="egg ticket">🎟️</span>
          <span className="egg clap">🎬</span>
          <span className="egg surprise">🥚</span>
        </div>
        <span className="celebration-fim" aria-hidden="true">FIM?</span>
      </div>
    </div>
  );
}
