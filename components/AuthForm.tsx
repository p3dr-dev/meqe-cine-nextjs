'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatPhone } from '@/lib/shared/rules';

type Mode = 'login' | 'register';

export default function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(mode === 'login' ? '/api/auth/login' : '/api/auth/cadastro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'login' ? { email, password } : { name, email, phone, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.message ?? 'Não foi possível continuar.');
        return;
      }
      router.push('/conta');
      router.refresh();
    } catch {
      setError('Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel auth-panel" onSubmit={submit}>
      <div className="admin-filters" role="group" aria-label="Modo de acesso">
        <button type="button" className={'chip' + (mode === 'login' ? ' active' : '')} aria-pressed={mode === 'login'} onClick={() => { setMode('login'); setError(''); }}>
          Entrar
        </button>
        <button type="button" className={'chip' + (mode === 'register' ? ' active' : '')} aria-pressed={mode === 'register'} onClick={() => { setMode('register'); setError(''); }}>
          Criar conta
        </button>
      </div>

      {mode === 'register' && (
        <div className="field">
          <label htmlFor="account-name">Nome completo *</label>
          <input id="account-name" autoComplete="name" required minLength={3} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
        </div>
      )}
      <div className="field">
        <label htmlFor="account-email">E-mail *</label>
        <input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
      {mode === 'register' && (
        <div className="field">
          <label htmlFor="account-phone">Celular com DDD (opcional)</label>
          <input id="account-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(formatPhone(event.target.value))} placeholder="(14) 99999-9999" />
        </div>
      )}
      <div className="field">
        <label htmlFor="account-password">Senha *</label>
        <input id="account-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} maxLength={200} value={password} onChange={(event) => setPassword(event.target.value)} />
        {mode === 'register' && <small className="muted">Mínimo de 8 caracteres.</small>}
      </div>

      {error && (
        <>
          <p className="error" role="alert">{error}</p>
          <p className="muted">Não consegue entrar? Nunca compartilhe sua senha. Se esqueceu, procure a bilheteria presencialmente; recuperação online está em tratativa.</p>
        </>
      )}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Enviando…' : mode === 'login' ? 'Entrar' : 'Criar conta e entrar'}
      </button>
      {mode === 'login' && (
        <p className="muted">
          <Link href="/recuperar-senha">Esqueci minha senha</Link>
        </p>
      )}
    </form>
  );
}
