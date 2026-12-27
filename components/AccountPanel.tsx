'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { formatPhone } from '@/lib/shared/rules';

interface User {
  name: string;
  email: string;
  emailVerifiedAt: string | null;
  phone: string | null;
  role: 'admin' | 'customer';
}

interface ActiveSession {
  id: string;
  current: boolean;
  createdAt: string;
  expiresAt: string;
}

function localDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function AccountPanel() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteMessage, setDeleteMessage] = useState('');
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [sessionsMessage, setSessionsMessage] = useState('');
  const [sessionsError, setSessionsError] = useState('');

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: { user: User | null }) => {
        setUser(data.user);
        setProfileName(data.user?.name ?? '');
        setProfilePhone(data.user?.phone ?? '');
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const loadSessions = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/sessoes', { cache: 'no-store' });
      if (!response.ok) {
        setSessionsError('Não foi possível listar as sessões agora. Tente atualizar a página.');
        return;
      }
      const data = (await response.json()) as { sessions: ActiveSession[]; total: number };
      setSessions(data.sessions);
      setSessionsError('');
    } catch {
      setSessionsError('Não foi possível listar as sessões agora. Tente atualizar a página.');
    }
  }, []);

  useEffect(() => {
    if (user) void loadSessions();
  }, [user, loadSessions]);

  async function revokeOtherSessions() {
    if (!window.confirm('Encerrar todas as outras sessões da sua conta? Os outros aparelhos precisarão entrar de novo.')) return;
    setBusy(true);
    setSessionsError('');
    setSessionsMessage('');
    try {
      const response = await fetch('/api/auth/sessoes', { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) {
        setSessionsError(result.message ?? 'Não foi possível encerrar as sessões.');
        return;
      }
      setSessionsMessage(result.sessionsRevoked + ' sessão(ões) encerrada(s).');
      await loadSessions();
    } catch {
      setSessionsError('Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria.');
    } finally {
      setBusy(false);
    }
  }

  async function endSession(session: ActiveSession) {
    if (!window.confirm('Encerrar esta sessão? O aparelho precisará entrar de novo.')) return;
    setBusy(true);
    setSessionsError('');
    setSessionsMessage('');
    try {
      const response = await fetch('/api/auth/sessoes/' + encodeURIComponent(session.id), { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) {
        setSessionsError(result.message ?? 'Não foi possível encerrar a sessão.');
        return;
      }
      setSessionsMessage('Sessão encerrada.');
      await loadSessions();
    } catch {
      setSessionsError('Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Mesmo sem rede o cookie local é limpo pela resposta; segue para a home.
    } finally {
      setBusy(false);
      router.push('/');
      router.refresh();
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError('');
    setProfileMessage('');
    setBusy(true);
    try {
      const response = await fetch('/api/auth/perfil', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      const result = await response.json();
      if (!response.ok) {
        setProfileError(result.message ?? 'Não foi possível salvar o perfil.');
        return;
      }
      setUser(result.user);
      setProfilePhone(result.user.phone ?? '');
      setProfileMessage('Perfil atualizado.');
    } catch {
      setProfileError('Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria.');
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');
    if (newPassword !== confirmPassword) {
      setPasswordError('A confirmação não confere com a nova senha.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/auth/senha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json();
      if (!response.ok) {
        setPasswordError(result.message ?? 'Não foi possível trocar a senha.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage('Senha alterada. As outras sessões foram encerradas.');
    } catch {
      setPasswordError('Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleteError('');
    if (!deleteConfirm) {
      setDeleteError('Marque a confirmação para excluir a conta.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/auth/conta', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setDeleteError(result.message ?? 'Não foi possível excluir a conta.');
        return;
      }
      setDeleteMessage('Conta excluída. Você saiu de todas as sessões. Pedidos foram mantidos de forma anonimizada para fins fiscais.');
      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 4_000);
    } catch {
      setDeleteError('Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="panel" role="status">Carregando sua conta…</div>;
  if (!user) {
    return (
      <div className="panel">
        <p>Você não está logado.</p>
        <div className="session-actions">
          <Link className="btn" href="/entrar">Entrar ou criar conta</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      <h2 className="mt-0">{user.name}</h2>
      <p className="muted">{user.email}{user.phone ? ' · ' + user.phone : ''}</p>
      {user.emailVerifiedAt ? (
        <p className="success">✓ E-mail verificado</p>
      ) : (
        <p className="muted">E-mail não verificado</p>
      )}
      <p className="pill">{user.role === 'admin' ? 'EQUIPE DO CINEMA' : 'CLIENTE'}</p>
      <div className="session-actions mt-18">
        <Link className="btn secondary" href="/reserva">Minhas reservas</Link>
        {user.role === 'admin' && <Link className="btn secondary" href="/admin">Painel administrativo</Link>}
        <button className="btn ghost" type="button" onClick={() => void logout()} disabled={busy}>
          {busy ? 'Saindo…' : 'Sair da conta'}
        </button>
      </div>

      <div className="sessions-block">
        <h3>Sessões ativas {sessions.length > 1 && <small className="muted">({sessions.length})</small>}</h3>
        <ul className="session-list">
          {sessions.map((session) => (
            <li key={session.id}>
              <span>{session.current ? 'Este aparelho · sessão atual' : 'Outro aparelho'}</span>
              <span className="muted-sm">Iniciada em {localDateTime(session.createdAt)} · expira em {localDateTime(session.expiresAt)}</span>
              {!session.current && (
                <button className="link-button" type="button" onClick={() => void endSession(session)} disabled={busy}>
                  Encerrar esta sessão
                </button>
              )}
            </li>
          ))}
          {!sessions.length && !sessionsError && <li className="muted">Nenhuma sessão ativa listada.</li>}
        </ul>
        {sessionsMessage && <p className="success" role="status">{sessionsMessage}</p>}
        {sessionsError && <p className="error" role="alert">{sessionsError}</p>}
        <button className="btn secondary" type="button" onClick={() => void revokeOtherSessions()} disabled={busy || sessions.length < 2}>
          Encerrar as outras sessões
        </button>
      </div>

      <details className="admin-create">
        <summary>Editar perfil</summary>
        <form onSubmit={saveProfile}>
          <div className="field">
            <label htmlFor="profile-name">Nome</label>
            <input id="profile-name" required minLength={3} maxLength={120} value={profileName} onChange={(event) => setProfileName(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="profile-phone">Celular com DDD</label>
            <input id="profile-phone" type="tel" inputMode="tel" value={profilePhone} onChange={(event) => setProfilePhone(formatPhone(event.target.value))} placeholder="(14) 99999-9999" />
          </div>
          {profileError && <p className="error" role="alert">{profileError}</p>}
          {profileMessage && <p className="success" role="status">{profileMessage}</p>}
          <button className="btn" type="submit" disabled={busy}>Salvar perfil</button>
        </form>
      </details>

      <details className="admin-create">
        <summary>Trocar senha</summary>
        <form onSubmit={changePassword}>
          <div className="field">
            <label htmlFor="current-password">Senha atual</label>
            <input id="current-password" type="password" autoComplete="current-password" required minLength={8} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="new-password">Nova senha</label>
            <input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="confirm-password">Confirmar nova senha</label>
            <input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
          </div>
          {passwordError && <p className="error" role="alert">{passwordError}</p>}
          {passwordMessage && <p className="success" role="status">{passwordMessage}</p>}
          <button className="btn" type="submit" disabled={busy}>Salvar nova senha</button>
        </form>
      </details>

      <details className="admin-create">
        <summary>Baixar ou excluir meus dados</summary>
        <p className="muted muted-sm">
          Baixe uma cópia dos seus dados ou exclua a conta. Pedidos já feitos são mantidos para fins fiscais, sem seus dados pessoais.
        </p>
        <div className="session-actions">
          <a className="btn secondary" href="/api/auth/dados">Baixar meus dados (JSON)</a>
        </div>
        <form onSubmit={deleteAccount}>
          <div className="field">
            <label htmlFor="delete-password">Confirme sua senha</label>
            <input id="delete-password" type="password" autoComplete="current-password" required value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} />
          </div>
          <label className="consent-label">
            <input type="checkbox" checked={deleteConfirm} onChange={(event) => setDeleteConfirm(event.target.checked)} />
            Entendo que minha conta e meus dados pessoais serão excluídos e não poderão ser recuperados.
          </label>
          {deleteError && <p className="error" role="alert">{deleteError}</p>}
          {deleteMessage && <p className="success" role="status">{deleteMessage}</p>}
          <button className="btn ghost" type="submit" disabled={busy || !!deleteMessage}>Excluir conta definitivamente</button>
        </form>
      </details>
    </div>
  );
}
