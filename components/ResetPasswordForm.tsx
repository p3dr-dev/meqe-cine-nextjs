'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';

const INVALID_LINK_MESSAGE = 'Este link não está mais válido. Peça um novo.';

export default function ResetPasswordForm() {
  const [token, setToken] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  // Token só no fragmento (#t=): lê, guarda em memória e limpa a URL — nunca query string/log.
  useEffect(() => {
    const fromHash = new URLSearchParams(window.location.hash.slice(1)).get('t');
    if (fromHash) {
      setToken(fromHash);
      window.history.replaceState(null, '', window.location.pathname);
    }
    setChecked(true);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    // Política espelhada da API (8-200 + confirmação) antes de consumir o token.
    if (newPassword.length < 8 || newPassword.length > 200) {
      setError('A senha precisa ter entre 8 e 200 caracteres.');
      return;
    }
    if (newPassword !== confirmation) {
      setError('As senhas não conferem.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/redefinir-senha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword, confirmation }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.message ?? INVALID_LINK_MESSAGE);
        return;
      }
      setDone(true);
    } catch {
      setError('Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria.');
    } finally {
      setBusy(false);
    }
  }

  if (!checked) return <p className="panel muted" role="status">Verificando o link…</p>;

  if (done) {
    return (
      <div className="panel" role="status">
        <p>Senha redefinida. Entre com a nova senha.</p>
        <p><Link className="btn" href="/entrar">Entrar com a nova senha</Link></p>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="panel">
        <p className="error" role="alert">{INVALID_LINK_MESSAGE}</p>
        <p><Link className="link-button" href="/recuperar-senha">Pedir um novo link</Link></p>
      </div>
    );
  }

  return (
    <form className="panel auth-panel" onSubmit={submit}>
      <div className="field">
        <label htmlFor="reset-password">Nova senha *</label>
        <input id="reset-password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
        <small className="muted">Entre 8 e 200 caracteres.</small>
      </div>
      <div className="field">
        <label htmlFor="reset-confirmation">Confirme a nova senha *</label>
        <input id="reset-confirmation" type="password" autoComplete="new-password" required minLength={8} maxLength={200} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Salvando…' : 'Redefinir senha'}
      </button>
    </form>
  );
}
