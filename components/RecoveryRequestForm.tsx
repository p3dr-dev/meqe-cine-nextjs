'use client';

import { useState, type FormEvent } from 'react';

const GENERIC_MESSAGE = 'Se o e-mail estiver cadastrado, enviamos as instruções.';

export default function RecoveryRequestForm() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/recuperacao-senha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      await response.json().catch(() => undefined);
      // Anti-oráculo: a mesma confirmação para e-mail cadastrado ou não (contrato Fatia 1).
      setSent(true);
    } catch {
      setError('Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria.');
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="panel" role="status">
        <p>{GENERIC_MESSAGE}</p>
        <p className="muted">Se a mensagem não chegar, confira a caixa de spam ou procure a bilheteria presencialmente.</p>
      </div>
    );
  }

  return (
    <form className="panel auth-panel" onSubmit={submit}>
      <div className="field">
        <label htmlFor="recovery-email">E-mail da conta *</label>
        <input id="recovery-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Enviando…' : 'Enviar instruções'}
      </button>
    </form>
  );
}
