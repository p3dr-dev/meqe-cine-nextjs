'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/** Anuncia a troca de rota para leitores de tela; o App Router não faz isso sozinho. */
export default function RouteAnnouncer() {
  const pathname = usePathname();
  const [message, setMessage] = useState('');
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    let attempts = 0;
    let timer = 0;
    const announce = () => {
      // O conteúdo da nova rota pode chegar depois do pathname: tenta de novo por até ~1,5s.
      const heading = document.querySelector('main h1, main h2')?.textContent?.replace(/\s+/g, ' ').trim();
      if (heading || attempts >= 10) {
        setMessage(heading ? 'Página carregada: ' + heading : 'Página carregada');
        return;
      }
      attempts += 1;
      timer = window.setTimeout(announce, 150);
    };
    timer = window.setTimeout(announce, 150);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return <div className="sr-only" role="status" aria-live="polite">{message}</div>;
}
