'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const INVALID_LINK_MESSAGE = 'Este link não está mais válido. Peça um novo.';

type Status = 'checking' | 'done' | 'invalid' | 'offline';

export default function VerifyEmailForm() {
  const [status, setStatus] = useState<Status>('checking');
  const fired = useRef(false);

  // Token só no fragmento (#t=): lê, limpa a URL e confirma uma única vez.
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    const token = new URLSearchParams(window.location.hash.slice(1)).get('t');
    if (token) window.history.replaceState(null, '', window.location.pathname);
    if (!token) {
      setStatus('invalid');
      return;
    }
    void (async () => {
      try {
        const response = await fetch('/api/auth/verificar-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        setStatus(response.ok ? 'done' : 'invalid');
      } catch {
        setStatus('offline');
      }
    })();
  }, []);

  if (status === 'checking') return <p className="panel muted" role="status">Verificando seu e-mail…</p>;

  if (status === 'done') {
    return (
      <div className="panel" role="status">
        <p>E-mail verificado.</p>
        <p><Link className="btn" href="/entrar">Entrar</Link></p>
      </div>
    );
  }

  if (status === 'offline') {
    return (
      <div className="panel">
        <p className="error" role="alert">Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria.</p>
      </div>
    );
  }

  return (
    <div className="panel">
      <p className="error" role="alert">{INVALID_LINK_MESSAGE}</p>
      <p><Link className="link-button" href="/entrar">Voltar ao acesso</Link></p>
    </div>
  );
}
