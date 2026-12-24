import {query, withTransaction} from './db';
import {authTokenTtlMs, generateAuthToken, hashAuthToken, type AuthTokenPurpose} from '@/lib/shared/auth-tokens';
import {getPasswordResetEmailAdapter, passwordResetLink, type PasswordResetEmailAdapter} from './email';

export const PURGE_EXPIRED_AUTH_TOKENS_SQL = `DELETE FROM cinema_auth_tokens WHERE expires_at < NOW() - INTERVAL '30 days'`;
export const PURGE_OLD_AUTH_TOKEN_EVENTS_SQL = `DELETE FROM cinema_auth_token_events WHERE created_at < NOW() - INTERVAL '12 months'`;
export const SUPERSEDE_USER_TOKENS_SQL = `UPDATE cinema_auth_tokens SET invalidated_at = NOW() WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL AND invalidated_at IS NULL`;
export const INSERT_AUTH_TOKEN_SQL = `INSERT INTO cinema_auth_tokens (user_id, purpose, token_hash, expires_at) VALUES ($1, $2, $3, $4)`;
export const CONSUME_AUTH_TOKEN_SQL = `UPDATE cinema_auth_tokens SET used_at = NOW() WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND invalidated_at IS NULL AND expires_at > NOW() RETURNING user_id`;
export const INVALIDATE_USER_TOKENS_SQL = `UPDATE cinema_auth_tokens SET invalidated_at = NOW() WHERE user_id = $1 AND used_at IS NULL AND invalidated_at IS NULL`;
export const RECORD_AUTH_TOKEN_EVENT_SQL = `INSERT INTO cinema_auth_token_events (user_id, action) VALUES ($1, $2)`;

/** RT-05: toda troca de senha invalida os tokens nao usados (todos os fins). */
export async function invalidateAllUserTokens(userId: string): Promise<void> {
  await query(INVALIDATE_USER_TOKENS_SQL, [userId]);
}

/** Emite token novo do fim pedido: purge >30d apos expirar, supersede os irmaos vivos (RT-04) e grava so o hash. */
export async function issueAuthToken(userId: string, purpose: AuthTokenPurpose): Promise<string> {
  const rawToken = generateAuthToken();
  const expiresAt = new Date(Date.now() + authTokenTtlMs(purpose));
  await withTransaction(async (client) => {
    await client.query(PURGE_EXPIRED_AUTH_TOKENS_SQL);
    await client.query(PURGE_OLD_AUTH_TOKEN_EVENTS_SQL); // F1-1: eventos >12m nao acumulam para sempre
    await client.query(SUPERSEDE_USER_TOKENS_SQL, [userId, purpose]);
    await client.query(INSERT_AUTH_TOKEN_SQL, [userId, purpose, hashAuthToken(rawToken), expiresAt]);
  });
  return rawToken;
}

/** Worker do pedido de reset (RT anti-oraculo): so ele resolve existencia; ramo inexistente
 *  gera+hasheia dummy de custo equivalente e descarta. Nunca loga e-mail/token/url. */
export async function processPasswordResetRequest(emailNormalized: string): Promise<void> {
  const found = await query<{id: string; email: string}>('SELECT id, email FROM cinema_users WHERE email = $1', [emailNormalized]);
  if (!found.rowCount) {
    hashAuthToken(generateAuthToken());
    return;
  }
  // F1-2: resolve o adapter ANTES de emitir - em producao (fake proibido) nenhum token orfao e gravado.
  let adapter: PasswordResetEmailAdapter | null = null;
  try { adapter = getPasswordResetEmailAdapter(); } catch { adapter = null; }
  if (!adapter) {
    hashAuthToken(generateAuthToken());
    console.error('[recuperacao] Falha no envio do e-mail de recuperacao.');
    return;
  }
  const user = found.rows[0];
  const rawToken = await issueAuthToken(user.id, 'password_reset');
  await query(RECORD_AUTH_TOKEN_EVENT_SQL, [user.id, 'reset_requested']);
  try {
    await adapter.sendPasswordReset({email: user.email, resetUrl: passwordResetLink(rawToken)});
  } catch {
    console.error('[recuperacao] Falha no envio do e-mail de recuperacao.');
  }
}

export async function processPasswordResetDummy(): Promise<void> {
  hashAuthToken(generateAuthToken());
}

/** Conclusao do reset em UMA transacao (RT-03): consumo atomico por hash+finalidade, lock da linha
 *  do usuario, senha nova (hash pre-computado pelo caller), invalidacao cruzada, revogacao de TODAS
 *  as sessoes, selo de e-mail verificado e auditoria minima - ou nada se aplica. */
export async function completePasswordReset(rawToken: string, newPasswordHash: string): Promise<boolean> {
  return withTransaction(async (client) => {
    const consumed = await client.query<{user_id: string}>(CONSUME_AUTH_TOKEN_SQL, [hashAuthToken(rawToken), 'password_reset']);
    if (!consumed.rowCount) {
      await client.query(RECORD_AUTH_TOKEN_EVENT_SQL, [null, 'reset_invalid']);
      return false;
    }
    const userId = consumed.rows[0].user_id;
    await client.query('SELECT id FROM cinema_users WHERE id = $1 FOR UPDATE', [userId]);
    await client.query('UPDATE cinema_users SET password_hash = $2, email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = $1', [userId, newPasswordHash]);
    await client.query(INVALIDATE_USER_TOKENS_SQL, [userId]);
    await client.query('UPDATE cinema_user_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
    await client.query(RECORD_AUTH_TOKEN_EVENT_SQL, [userId, 'reset_completed']);
    return true;
  });
}

/** Conclusao da verificacao de e-mail: consome o token do outro fim e so marca o selo (RT-06). */
export async function completeEmailVerification(rawToken: string): Promise<boolean> {
  return withTransaction(async (client) => {
    const consumed = await client.query<{user_id: string}>(CONSUME_AUTH_TOKEN_SQL, [hashAuthToken(rawToken), 'email_verify']);
    if (!consumed.rowCount) {
      await client.query(RECORD_AUTH_TOKEN_EVENT_SQL, [null, 'verify_invalid']);
      return false;
    }
    const userId = consumed.rows[0].user_id;
    await client.query('UPDATE cinema_users SET email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = $1', [userId]);
    await client.query(RECORD_AUTH_TOKEN_EVENT_SQL, [userId, 'verify_completed']);
    return true;
  });
}
