import { createHmac, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { spDayStart, spNextDayStart } from '@/lib/shared/day-range';
import { escapeLike } from '@/lib/shared/search';
import { query, withTransaction } from './db';
import { AppError } from './errors';
import { verifyAdminToken } from './security';
import { invalidateAllUserTokens } from './auth-tokens';
import { toShapedAccountUser, type AccountUserRow } from '@/lib/shared/account-user';

const scrypt = promisify(scryptCallback) as (password: string, salt: string, keylen: number) => Promise<Buffer>;

const SESSION_COOKIE = 'meqe_user';
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type UserRole = 'admin' | 'customer';

export interface AccountUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  /** Selo de e-mail verificado (F2-2): ISO-8601 ou null; exposto em /api/auth/me. */
  emailVerifiedAt: string | null;
}

function sessionSecret(): string {
  const secret = process.env.CINEMA_ADMIN_TOKEN;
  if (secret && Buffer.byteLength(secret) >= 32) return secret;
  if (process.env.NODE_ENV === 'development') return 'meqe-cine-local-account-session-key';
  throw new AppError('A autenticação não está configurada.', 'APP_NOT_CONFIGURED', 503);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('base64url');
  const derived = await scrypt(password, salt, 64);
  return 'scrypt$' + salt + '$' + derived.toString('base64url');
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, salt, hash] = stored.split('$');
  if (algo !== 'scrypt' || !salt || !hash) return false;
  const derived = await scrypt(password, salt, 64);
  const expected = Buffer.from(hash, 'base64url');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

interface AccountInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  phone?: unknown;
}

function validatedAccount(body: unknown, allowedRoles: UserRole[]): { name: string; email: string; password: string; phone: string | null; role: UserRole } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Dados do cadastro inválidos.', 'INVALID_REQUEST', 400);
  }
  const input = body as AccountInput & { role?: unknown };
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const phone = typeof input.phone === 'string' ? input.phone.replace(/\D/g, '') : '';

  if (name.length < 3 || name.length > 120) throw new AppError('Informe um nome entre 3 e 120 caracteres.', 'INVALID_REQUEST', 400);
  if (email.length > 254 || !EMAIL.test(email)) throw new AppError('Informe um e-mail válido.', 'INVALID_REQUEST', 400);
  if (password.length < 8 || password.length > 200) throw new AppError('A senha deve ter de 8 a 200 caracteres.', 'INVALID_REQUEST', 400);
  if (phone && (phone.length < 10 || phone.length > 13)) throw new AppError('Informe um telefone válido com DDD.', 'INVALID_REQUEST', 400);

  const role: UserRole = allowedRoles.includes(input.role as UserRole) ? (input.role as UserRole) : allowedRoles[0];
  return { name, email, password, phone: phone || null, role };
}

export async function createAccount(body: unknown, allowedRoles: UserRole[] = ['customer']): Promise<AccountUser> {
  const input = validatedAccount(body, allowedRoles);
  const existing = await query('SELECT 1 FROM cinema_users WHERE email = $1', [input.email]);
  if (existing.rowCount) throw new AppError('Este e-mail já está cadastrado.', 'EMAIL_TAKEN', 409);

  const id = randomUUID();
  await query(
    'INSERT INTO cinema_users (id, email, name, phone, password_hash, role) VALUES ($1, $2, $3, $4, $5, $6)',
    [id, input.email, input.name, input.phone, await hashPassword(input.password), input.role],
  );
  return { id, email: input.email, name: input.name, phone: input.phone, role: input.role, emailVerifiedAt: null };
}

export async function loginAccount(body: unknown): Promise<AccountUser> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Informe e-mail e senha.', 'INVALID_REQUEST', 400);
  }
  const value = body as { email?: unknown; password?: unknown };
  const email = typeof value.email === 'string' ? value.email.trim().toLowerCase() : '';
  const password = typeof value.password === 'string' ? value.password : '';
  if (!EMAIL.test(email) || !password) throw new AppError('E-mail ou senha inválidos.', 'INVALID_CREDENTIALS', 401);

  const result = await query<AccountUserRow & { password_hash: string }>(
    'SELECT id, email, name, phone, role, email_verified_at, password_hash FROM cinema_users WHERE email = $1',
    [email],
  );
  if (!result.rowCount || !(await verifyPassword(password, result.rows[0].password_hash))) {
    throw new AppError('E-mail ou senha inválidos.', 'INVALID_CREDENTIALS', 401);
  }
  return toShapedAccountUser(result.rows[0]);
}

function sign(payload: string): string {
  return createHmac('sha256', sessionSecret()).update('meqe-user-session:' + payload).digest('base64url');
}

function userCookie(request: Request): string | undefined {
  return request.headers.get('cookie')
    ?.split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(SESSION_COOKIE + '='))
    ?.slice(SESSION_COOKIE.length + 1);
}

export async function createUserSessionCookie(user: AccountUser): Promise<string> {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = randomBytes(16).toString('base64url');
  const payload = expiresAt + '.' + nonce + '.' + user.id;
  await query(
    'INSERT INTO cinema_user_sessions (nonce, user_id, expires_at) VALUES ($1, $2, to_timestamp($3))',
    [nonce, user.id, expiresAt],
  );
  await query("DELETE FROM cinema_user_sessions WHERE expires_at < NOW() - INTERVAL '1 day'");
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return SESSION_COOKIE + '=' + payload + '.' + sign(payload) + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + SESSION_TTL_SECONDS + secure;
}

export function clearUserSessionCookie(): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return SESSION_COOKIE + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' + secure;
}

export async function getUserFromRequest(request: Request): Promise<AccountUser | null> {
  return getUserFromCookieValue(userCookie(request));
}

export async function getUserFromCookieValue(cookie: string | undefined): Promise<AccountUser | null> {
  if (!cookie) return null;
  const parts = cookie.split('.');
  if (parts.length !== 4) return null;
  const [expiresAtText, nonce, userId, signature] = parts;
  const expiresAt = Number(expiresAtText);
  if (!/^\d+$/.test(expiresAtText ?? '') || !nonce || !userId || !signature || expiresAt <= Date.now() / 1000) return null;

  const payload = expiresAtText + '.' + nonce + '.' + userId;
  if (!safeEqual(signature, sign(payload))) return null;

  const result = await query<AccountUserRow>(
    `SELECT users.id, users.email, users.name, users.phone, users.role, users.email_verified_at AS email_verified_at
     FROM cinema_user_sessions AS sessions
     JOIN cinema_users AS users ON users.id = sessions.user_id
     WHERE sessions.nonce = $1 AND sessions.user_id = $2 AND sessions.revoked_at IS NULL AND sessions.expires_at > NOW()`,
    [nonce, userId],
  );
  return result.rows[0] ? toShapedAccountUser(result.rows[0]) : null;
}

export async function updateProfile(request: Request, body: unknown): Promise<AccountUser> {
  const user = await getUserFromRequest(request);
  if (!user) throw new AppError('Entre na sua conta para editar o perfil.', 'UNAUTHORIZED', 401);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Informe nome e telefone.', 'INVALID_REQUEST', 400);
  }
  const value = body as { name?: unknown; phone?: unknown };
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  const phone = typeof value.phone === 'string' ? value.phone.replace(/\D/g, '') : '';
  if (name.length < 3 || name.length > 120) throw new AppError('Informe um nome entre 3 e 120 caracteres.', 'INVALID_REQUEST', 400);
  if (phone && (phone.length < 10 || phone.length > 13)) throw new AppError('Informe um telefone válido com DDD.', 'INVALID_REQUEST', 400);

  await query('UPDATE cinema_users SET name = $2, phone = $3 WHERE id = $1', [user.id, name, phone || null]);
  return { ...user, name, phone: phone || null };
}

/** Promove ou rebaixa uma conta entre cliente e administrador; registra na auditoria. */
export async function changeAccountRole(actor: string, userId: string, role: unknown): Promise<AccountUser> {
  if (role !== 'admin' && role !== 'customer') {
    throw new AppError('Papel inválido. Use admin ou customer.', 'INVALID_REQUEST', 400);
  }
  if (actor === userId) {
    throw new AppError('Você não pode alterar o próprio papel.', 'SELF_ROLE_CHANGE', 409);
  }
  const found = await query<AccountUserRow>(
    'SELECT id, email, name, phone, role, email_verified_at FROM cinema_users WHERE id = $1',
    [userId],
  );
  if (!found.rowCount) throw new AppError('Conta não encontrada.', 'ACCOUNT_NOT_FOUND', 404);
  const current = toShapedAccountUser(found.rows[0]);
  if (current.role === role) return current;

  await query('UPDATE cinema_users SET role = $2 WHERE id = $1', [userId, role]);
  await recordAccountAudit(actor, userId, role === 'admin' ? 'role-promoted' : 'role-demoted');
  return { ...current, role };
}

/** Encerra todas as sessões de uma conta (logout forçado); registra na auditoria. */
export async function revokeAccountSessions(actor: string, userId: string): Promise<{ userId: string; sessionsRevoked: number }> {
  const found = await query<{ id: string }>('SELECT id FROM cinema_users WHERE id = $1', [userId]);
  if (!found.rowCount) throw new AppError('Conta não encontrada.', 'ACCOUNT_NOT_FOUND', 404);

  const revoked = await query(
    'UPDATE cinema_user_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
    [userId],
  );
  await recordAccountAudit(actor, userId, 'sessions-revoked');
  return { userId, sessionsRevoked: revoked.rowCount ?? 0 };
}

/** Exclui uma conta sem pedidos; a auditoria guarda o snapshot e sobrevive à exclusão. */
export async function deleteAccount(actor: string, userId: string): Promise<{ userId: string; deleted: true }> {
  if (actor === userId) {
    throw new AppError('Você não pode excluir a própria conta por aqui.', 'SELF_ACCOUNT_DELETE', 409);
  }
  const found = await query<{ id: string; email: string; name: string }>(
    'SELECT id, email, name FROM cinema_users WHERE id = $1',
    [userId],
  );
  if (!found.rowCount) throw new AppError('Conta não encontrada.', 'ACCOUNT_NOT_FOUND', 404);

  const orders = await query<{ count: string }>('SELECT COUNT(*) FROM cinema_orders WHERE user_id = $1', [userId]);
  if (Number(orders.rows[0].count) > 0) {
    throw new AppError('Esta conta tem pedidos e não pode ser excluída.', 'ACCOUNT_HAS_ORDERS', 409);
  }

  const account = found.rows[0];
  await withTransaction(async (client) => {
    const deleted = await client.query('DELETE FROM cinema_users WHERE id = $1', [userId]);
    if (!deleted.rowCount) throw new AppError('Conta não encontrada.', 'ACCOUNT_NOT_FOUND', 404);
    // A conta já não existe: o snapshot mantém a auditoria legível.
    await client.query(
      `INSERT INTO cinema_account_audit (actor, target_user_id, action, target_email, target_name)
       VALUES ($1, NULL, 'account-deleted', $2, $3)`,
      [actor, account.email, account.name],
    );
  });
  return { userId, deleted: true };
}

/** Registra uma ação da equipe sobre uma conta (com snapshot do alvo) para consulta posterior no painel. */
export async function recordAccountAudit(actor: string, targetUserId: string, action: string): Promise<void> {
  await query(
    `INSERT INTO cinema_account_audit (actor, target_user_id, action, target_email, target_name)
     SELECT $1, id, $3, email, name FROM cinema_users WHERE id = $2`,
    [actor, targetUserId, action],
  );
}

/** Redefinição assistida pela equipe: troca a senha, encerra sessões e registra auditoria. */
export async function resetAccountPassword(actor: string, body: unknown): Promise<{ user: AccountUser; sessionsRevoked: number }> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Informe o e-mail da conta e a nova senha.', 'INVALID_REQUEST', 400);
  }
  const value = body as { email?: unknown; newPassword?: unknown };
  const email = typeof value.email === 'string' ? value.email.trim().toLowerCase() : '';
  const newPassword = typeof value.newPassword === 'string' ? value.newPassword : '';
  if (!EMAIL.test(email)) throw new AppError('Informe um e-mail válido.', 'INVALID_REQUEST', 400);
  if (newPassword.length < 8 || newPassword.length > 200) {
    throw new AppError('A nova senha deve ter de 8 a 200 caracteres.', 'INVALID_REQUEST', 400);
  }

  const found = await query<AccountUserRow>(
    'SELECT id, email, name, phone, role, email_verified_at FROM cinema_users WHERE email = $1',
    [email],
  );
  if (!found.rowCount) throw new AppError('Conta não encontrada.', 'ACCOUNT_NOT_FOUND', 404);
  const user = toShapedAccountUser(found.rows[0]);

  await query('UPDATE cinema_users SET password_hash = $2 WHERE id = $1', [user.id, await hashPassword(newPassword)]);
  const revoked = await query(
    'UPDATE cinema_user_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
    [user.id],
  );
  await invalidateAllUserTokens(user.id); // RT-05: reset assistido tambem invalida tokens vivos
  await recordAccountAudit(actor, user.id, 'password-reset');
  return { user, sessionsRevoked: revoked.rowCount ?? 0 };
}

export async function changePassword(request: Request, body: unknown): Promise<{ changed: true }> {
  const user = await getUserFromRequest(request);
  if (!user) throw new AppError('Entre na sua conta para trocar a senha.', 'UNAUTHORIZED', 401);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Informe a senha atual e a nova.', 'INVALID_REQUEST', 400);
  }
  const value = body as { currentPassword?: unknown; newPassword?: unknown };
  const currentPassword = typeof value.currentPassword === 'string' ? value.currentPassword : '';
  const newPassword = typeof value.newPassword === 'string' ? value.newPassword : '';
  if (currentPassword.length < 8 || newPassword.length < 8 || newPassword.length > 200) {
    throw new AppError('A nova senha deve ter de 8 a 200 caracteres.', 'INVALID_REQUEST', 400);
  }
  if (currentPassword === newPassword) {
    throw new AppError('A nova senha precisa ser diferente da atual.', 'INVALID_REQUEST', 400);
  }

  const result = await query<{ password_hash: string }>('SELECT password_hash FROM cinema_users WHERE id = $1', [user.id]);
  if (!result.rowCount || !(await verifyPassword(currentPassword, result.rows[0].password_hash))) {
    throw new AppError('Senha atual incorreta.', 'INVALID_CREDENTIALS', 401);
  }

  await query('UPDATE cinema_users SET password_hash = $2 WHERE id = $1', [user.id, await hashPassword(newPassword)]);
  // Encerra as outras sessões; a atual continua válida.
  const currentNonce = userCookie(request)?.split('.')[1];
  await query(
    'UPDATE cinema_user_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL AND nonce <> $2',
    [user.id, currentNonce ?? ''],
  );
  await invalidateAllUserTokens(user.id); // RT-05: troca logada tambem invalida tokens vivos
  return { changed: true };
}

/**
 * Exclusão da própria conta (LGPD): confere a senha, anonimiza os pedidos
 * mantendo os registros comerciais e remove a conta (sessões em cascata).
 */
export async function deleteOwnAccount(request: Request, body: unknown): Promise<void> {
  const user = await getUserFromRequest(request);
  if (!user) throw new AppError('Entre na sua conta para excluir a conta.', 'UNAUTHORIZED', 401);
  const password = body && typeof body === 'object' && !Array.isArray(body) && typeof (body as { password?: unknown }).password === 'string'
    ? (body as { password: string }).password
    : '';
  if (!password) throw new AppError('Confirme sua senha para excluir a conta.', 'INVALID_REQUEST', 400);

  const stored = await query<{ password_hash: string }>('SELECT password_hash FROM cinema_users WHERE id = $1', [user.id]);
  if (!stored.rowCount || !(await verifyPassword(password, stored.rows[0].password_hash))) {
    throw new AppError('Senha incorreta.', 'INVALID_CREDENTIALS', 401);
  }

  await withTransaction(async (client) => {
    // O pedido continua no histórico do cinema (valores, sessão, assentos), sem dados pessoais.
    await client.query(
      `UPDATE cinema_orders
       SET user_id = NULL, buyer_name = 'Conta excluída', buyer_phone = '', buyer_email = NULL
       WHERE user_id = $1`,
      [user.id],
    );
    await client.query('DELETE FROM cinema_users WHERE id = $1', [user.id]);
  });
}

export interface ActiveSession {
  id: string;
  current: boolean;
  createdAt: string;
  expiresAt: string;
}

/** Identificador opaco e estável da sessão: não revela o nonce que compõe o cookie. */
function sessionOpaqueId(nonce: string): string {
  return createHmac('sha256', sessionSecret()).update('meqe-session-id:' + nonce).digest('base64url').slice(0, 22);
}

/** Sessões ativas da conta logada, sem expor o nonce do cookie. */
export async function listUserSessions(request: Request): Promise<{ sessions: ActiveSession[]; total: number }> {
  const user = await getUserFromRequest(request);
  if (!user) throw new AppError('Entre na sua conta para ver as sessões.', 'UNAUTHORIZED', 401);
  const currentNonce = userCookie(request)?.split('.')[1] ?? '';
  const [result, count] = await Promise.all([
    query<{ nonce: string; created_at: Date; expires_at: Date }>(
      `SELECT nonce, created_at, expires_at FROM cinema_user_sessions
       WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 20`,
      [user.id],
    ),
    query<{ count: string }>(
      'SELECT COUNT(*) FROM cinema_user_sessions WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > NOW()',
      [user.id],
    ),
  ]);
  return {
    sessions: result.rows.map((row) => ({
      id: sessionOpaqueId(row.nonce),
      current: row.nonce === currentNonce,
      createdAt: row.created_at.toISOString(),
      expiresAt: row.expires_at.toISOString(),
    })),
    total: Number(count.rows[0].count),
  };
}

/** Encerra uma sessão específica da conta (nunca a atual), identificada pelo id opaco. */
export async function revokeUserSessionById(request: Request, sessionId: string): Promise<{ revoked: true }> {
  const user = await getUserFromRequest(request);
  if (!user) throw new AppError('Entre na sua conta para encerrar a sessão.', 'UNAUTHORIZED', 401);
  const currentNonce = userCookie(request)?.split('.')[1] ?? '';
  const result = await query<{ nonce: string }>(
    'SELECT nonce FROM cinema_user_sessions WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > NOW()',
    [user.id],
  );
  const target = result.rows.find((row) => sessionOpaqueId(row.nonce) === sessionId);
  if (!target) throw new AppError('Sessão não encontrada.', 'SESSION_NOT_FOUND', 404);
  if (target.nonce === currentNonce) {
    throw new AppError('A sessão atual não pode ser encerrada por aqui. Use "Sair da conta".', 'CURRENT_SESSION', 409);
  }
  await query('UPDATE cinema_user_sessions SET revoked_at = NOW() WHERE nonce = $1', [target.nonce]);
  return { revoked: true };
}

/** Encerra as outras sessões da conta, mantendo a atual. */
export async function revokeOtherUserSessions(request: Request): Promise<{ sessionsRevoked: number }> {
  const user = await getUserFromRequest(request);
  if (!user) throw new AppError('Entre na sua conta para encerrar as sessões.', 'UNAUTHORIZED', 401);
  const currentNonce = userCookie(request)?.split('.')[1] ?? '';
  const revoked = await query(
    'UPDATE cinema_user_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL AND nonce <> $2',
    [user.id, currentNonce],
  );
  return { sessionsRevoked: revoked.rowCount ?? 0 };
}

export async function revokeUserSession(request: Request): Promise<void> {
  const nonce = userCookie(request)?.split('.')[1];
  if (!nonce) return;
  await query('UPDATE cinema_user_sessions SET revoked_at = NOW() WHERE nonce = $1 AND revoked_at IS NULL', [nonce]);
}

/** Aceita o token administrativo, o cookie de sessão admin ou a conta logada com papel admin. */
export async function requireAdmin(request: Request): Promise<'bearer' | 'session' | 'user'> {
  try {
    return await verifyAdminToken(request);
  } catch {
    const user = await getUserFromRequest(request);
    if (user?.role === 'admin') return 'user';
    throw new AppError('Acesso administrativo necessário.', 'UNAUTHORIZED', 401);
  }
}

export interface AccountSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  activeSessions: number;
}

export interface AccountListFilters {
  query?: string;
  role?: 'all' | 'admin' | 'customer';
  sort?: 'recent' | 'name' | 'role';
}

export interface AccountPage {
  accounts: AccountSummary[];
  total: number;
  counts: { all: number; admin: number; customer: number };
}

interface AccountRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  active_sessions: string;
}

interface AccountFilterSql {
  values: unknown[];
  where: string;
  termWhere: string;
  termValues: unknown[];
}

function buildAccountFilters(filters: AccountListFilters): AccountFilterSql {
  const term = (filters.query ?? '').trim().slice(0, 120);
  const role = filters.role === 'admin' || filters.role === 'customer' ? filters.role : 'all';

  const termValues: unknown[] = term ? ['%' + escapeLike(term) + '%'] : [];
  const termWhere = term ? '(name ILIKE $1 OR email ILIKE $1)' : '';
  const values: unknown[] = [...termValues];
  const conditions = termWhere ? [termWhere] : [];
  if (role !== 'all') {
    values.push(role);
    conditions.push('role = $' + values.length);
  }
  return {
    values,
    where: conditions.length ? ' WHERE ' + conditions.join(' AND ') : '',
    termWhere,
    termValues,
  };
}

const ACCOUNT_SELECT = 'SELECT id, name, email, role, created_at,' +
  ' (SELECT COUNT(*) FROM cinema_user_sessions AS sessions' +
  '   WHERE sessions.user_id = cinema_users.id AND sessions.revoked_at IS NULL AND sessions.expires_at > NOW()) AS active_sessions' +
  ' FROM cinema_users';

function accountOrderBy(sort: AccountListFilters['sort']): string {
  return sort === 'name'
    ? ' ORDER BY name ASC, email ASC'
    : sort === 'role'
      ? ' ORDER BY role ASC, name ASC, email ASC'
      : ' ORDER BY created_at DESC, email ASC';
}

function mapAccountRow(row: AccountRow): AccountSummary {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at.toISOString(),
    activeSessions: Number(row.active_sessions),
  };
}

/** Página de contas com busca por nome/e-mail e filtro de papel feitos no banco. */
export async function listAccounts(limit = 100, offset = 0, filters: AccountListFilters = {}): Promise<AccountPage> {
  const capped = Number.isFinite(limit) && limit >= 1 ? Math.min(Math.floor(limit), 200) : 100;
  const skip = Number.isFinite(offset) && offset >= 0 ? Math.floor(offset) : 0;
  const sql = buildAccountFilters(filters);

  const [result, count, grouped] = await Promise.all([
    query<AccountRow>(
      ACCOUNT_SELECT + sql.where + accountOrderBy(filters.sort) +
        ' LIMIT $' + (sql.values.length + 1) + ' OFFSET $' + (sql.values.length + 2),
      [...sql.values, capped, skip],
    ),
    query<{ count: string }>('SELECT COUNT(*) FROM cinema_users' + sql.where, sql.values),
    query<{ role: UserRole; count: string }>(
      'SELECT role, COUNT(*) FROM cinema_users' + (sql.termWhere ? ' WHERE ' + sql.termWhere : '') + ' GROUP BY role',
      sql.termValues,
    ),
  ]);
  const byRole = new Map(grouped.rows.map((row) => [row.role, Number(row.count)]));
  const adminCount = byRole.get('admin') ?? 0;
  const customerCount = byRole.get('customer') ?? 0;
  return {
    accounts: result.rows.map(mapAccountRow),
    total: Number(count.rows[0].count),
    counts: { all: adminCount + customerCount, admin: adminCount, customer: customerCount },
  };
}

/** Todas as contas que casam com os filtros, para exportação CSV (limite de segurança de 5000 linhas). */
export async function exportAccounts(filters: AccountListFilters = {}): Promise<AccountSummary[]> {
  const sql = buildAccountFilters(filters);
  const result = await query<AccountRow>(
    ACCOUNT_SELECT + sql.where + accountOrderBy(filters.sort) + ' LIMIT 5000',
    sql.values,
  );
  return result.rows.map(mapAccountRow);
}

export interface AccountAuditEntry {
  id: string;
  action: string;
  actor: string;
  targetName: string;
  targetEmail: string;
  createdAt: string;
}

export interface AccountAuditPage {
  entries: AccountAuditEntry[];
  total: number;
  actions: Array<{ action: string; count: number }>;
}

interface AuditFilters {
  action?: string;
  from?: string;
  to?: string;
}

interface AuditFilterSql {
  values: unknown[];
  conditions: string[];
  periodValues: unknown[];
  periodConditions: string[];
}

function buildAuditFilters(filters: AuditFilters): AuditFilterSql {
  const actionFilter = /^[a-z-]{1,40}$/.test(filters.action ?? '') ? filters.action as string : '';

  const periodValues: unknown[] = [];
  const periodConditions: string[] = [];
  if (filters.from) {
    const start = spDayStart(filters.from);
    if (!start) throw new AppError('Data inválida. Use AAAA-MM-DD.', 'INVALID_REQUEST', 400);
    periodValues.push(start);
    periodConditions.push('created_at >= $' + periodValues.length);
  }
  if (filters.to) {
    const end = spNextDayStart(filters.to);
    if (!end) throw new AppError('Data inválida. Use AAAA-MM-DD.', 'INVALID_REQUEST', 400);
    periodValues.push(end);
    periodConditions.push('created_at < $' + periodValues.length);
  }
  if (periodConditions.length === 2 && (periodValues[0] as string) >= (periodValues[1] as string)) {
    throw new AppError('O início do período deve ser anterior ao fim.', 'INVALID_REQUEST', 400);
  }

  const values: unknown[] = [...periodValues];
  const conditions: string[] = [...periodConditions];
  if (actionFilter) {
    values.push(actionFilter);
    conditions.push('action = $' + values.length);
  }
  return { values, conditions, periodValues, periodConditions };
}

interface AuditRow {
  id: string;
  action: string;
  actor: string;
  created_at: Date;
  target_name: string;
  target_email: string;
  actor_email: string | null;
}

const AUDIT_SELECT = `SELECT audit.id, audit.action, audit.actor, audit.created_at,
   COALESCE(target.name, audit.target_name, 'Conta excluída') AS target_name,
   COALESCE(target.email, audit.target_email, '') AS target_email,
   actor.email AS actor_email
 FROM cinema_account_audit AS audit
 LEFT JOIN cinema_users AS target ON target.id = audit.target_user_id
 LEFT JOIN cinema_users AS actor ON actor.id::text = audit.actor`;

function mapAuditRow(row: AuditRow): AccountAuditEntry {
  return {
    id: String(row.id),
    action: row.action,
    actor: row.actor_email ?? row.actor,
    targetName: row.target_name,
    targetEmail: row.target_email,
    createdAt: row.created_at.toISOString(),
  };
}
/** Página das ações da equipe sobre contas, com filtros opcionais de ação e período (dias de São Paulo). */
export async function getAccountAudit(
  limit = 50,
  offset = 0,
  filters: { action?: string; from?: string; to?: string } = {},
): Promise<AccountAuditPage> {
  const capped = Number.isFinite(limit) && limit >= 1 ? Math.min(Math.floor(limit), 100) : 50;
  const skip = Number.isFinite(offset) && offset >= 0 ? Math.floor(offset) : 0;
  const sql = buildAuditFilters(filters);
  const where = sql.conditions.length ? ' WHERE ' + sql.conditions.join(' AND ') : '';
  // Na consulta com JOIN as colunas precisam ser qualificadas pelo alias da auditoria.
  const pageWhere = sql.conditions.length ? ' WHERE ' + sql.conditions.map((condition) => 'audit.' + condition).join(' AND ') : '';
  const periodWhere = sql.periodConditions.length ? ' WHERE ' + sql.periodConditions.join(' AND ') : '';
  const [result, count, grouped] = await Promise.all([
    query<AuditRow>(
      AUDIT_SELECT + pageWhere + ' ORDER BY audit.created_at DESC, audit.id DESC' +
        ' LIMIT $' + (sql.values.length + 1) + ' OFFSET $' + (sql.values.length + 2),
      [...sql.values, capped, skip],
    ),
    query<{ count: string }>('SELECT COUNT(*) FROM cinema_account_audit' + where, sql.values),
    query<{ action: string; count: string }>(
      'SELECT action, COUNT(*) FROM cinema_account_audit' + periodWhere + ' GROUP BY action ORDER BY action',
      sql.periodValues,
    ),
  ]);
  return {
    entries: result.rows.map(mapAuditRow),
    total: Number(count.rows[0].count),
    actions: grouped.rows.map((row) => ({ action: row.action, count: Number(row.count) })),
  };
}

/** Ações que casam com os filtros, para exportação CSV (limite de segurança de 5000 linhas). */
export async function exportAccountAudit(filters: AuditFilters = {}): Promise<AccountAuditEntry[]> {
  const sql = buildAuditFilters(filters);
  const pageWhere = sql.conditions.length ? ' WHERE ' + sql.conditions.map((condition) => 'audit.' + condition).join(' AND ') : '';
  const result = await query<AuditRow>(
    AUDIT_SELECT + pageWhere + ' ORDER BY audit.created_at DESC, audit.id DESC LIMIT 5000',
    sql.values,
  );
  return result.rows.map(mapAuditRow);
}
