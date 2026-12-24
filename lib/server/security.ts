import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { query } from './db';
import { AppError } from './errors';

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get('origin');
  const configuredBaseUrl = process.env.APP_BASE_URL;

  if (!origin) throw new AppError('Origem da solicitação ausente.', 'INVALID_ORIGIN', 403);
  if (process.env.NODE_ENV === 'development') {
    try {
      // Atrás de túnel/proxy local, o navegador enxerga https://dominio e o Next
      // recebe http://127.0.0.1: porta; em desenvolvimento confiamos nos cabeçalhos.
      const forwardedHost = request.headers.get('x-forwarded-host');
      const forwardedProto = request.headers.get('x-forwarded-proto');
      const requestUrl = forwardedHost
        ? new URL(`${forwardedProto ?? 'https'}://${forwardedHost}`)
        : new URL(request.url);
      const requestOrigin = new URL(origin);
      const devAllowedHosts = new Set([
        'localhost', '127.0.0.1', '[::1]', '0.0.0.0',
        ...(process.env.MEQE_DEV_ALLOWED_HOSTS ?? '').split(',').map((host) => host.trim().toLowerCase()).filter(Boolean),
      ]);
      const devHostAllowed = (hostname: string): boolean => {
        const host = hostname.toLowerCase();
        if (devAllowedHosts.has(host)) return true;
        for (const entry of devAllowedHosts) {
          if (entry.startsWith('.') && host.endsWith(entry)) return true;
        }
        return false;
      };
      if (devHostAllowed(requestUrl.hostname) && devHostAllowed(requestOrigin.hostname)) return;
    } catch {
      // Fall through to the configured-origin check below.
    }
  }
  if (!configuredBaseUrl) {
    throw new AppError('O endereço público do site não está configurado.', 'APP_NOT_CONFIGURED', 503);
  }

  let allowedOrigin: string;
  let requestOrigin: string;
  try {
    allowedOrigin = new URL(configuredBaseUrl).origin;
    requestOrigin = new URL(origin).origin;
  } catch {
    throw new AppError('Origem da solicitação inválida.', 'INVALID_ORIGIN', 403);
  }

  if (requestOrigin !== allowedOrigin) {
    throw new AppError('Origem da solicitação não autorizada.', 'INVALID_ORIGIN', 403);
  }
}

function resolveRateLimitSecret(): string {
  const configuredSecret = process.env.RATE_LIMIT_SECRET;
  const secret = configuredSecret && Buffer.byteLength(configuredSecret) >= 32
    ? configuredSecret
    : process.env.NODE_ENV === 'development'
      ? 'meqe-cine-local-development-rate-limit-key'
      : undefined;
  if (!secret) {
    throw new AppError('A proteção contra abuso não está configurada.', 'APP_NOT_CONFIGURED', 503);
  }
  return secret;
}

/** Identidade HMAC rotulada (ex.: e-mail normalizado do reset, RT-08) sem gravar o valor em claro. */
export function hmacRateLimitIdentity(label: string, value: string): string {
  return createHmac('sha256', resolveRateLimitSecret()).update(label + ':' + value).digest('hex');
}

export function getRateLimitIdentity(request: Request): string {
  const secret = resolveRateLimitSecret();

  const trustedIp = process.env.VERCEL
    ? request.headers.get('x-vercel-forwarded-for')
    : request.headers.get('x-forwarded-for') ?? 'local-development';
  const ip = trustedIp?.split(',')[0]?.trim();
  if (!ip) {
    throw new AppError('Não foi possível identificar a origem da solicitação.', 'RATE_LIMIT_UNAVAILABLE', 503);
  }

  return createHmac('sha256', secret).update(ip).digest('hex');
}

function getAdminSecret(): string {
  const expected = process.env.CINEMA_ADMIN_TOKEN;
  if (expected && Buffer.byteLength(expected) >= 32) return expected;
  if (process.env.NODE_ENV === 'development') return 'meqe-cine-local-admin-development-only';
  if (!expected || Buffer.byteLength(expected) < 32) {
    throw new AppError('A autenticação administrativa não está configurada.', 'APP_NOT_CONFIGURED', 503);
  }
  return expected;
}

function tokenMatches(supplied: string, expected: string): boolean {
  const actualBytes = Buffer.from(supplied);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export function verifyAdminCredentials(supplied: unknown): void {
  const expected = getAdminSecret();
  if (typeof supplied !== 'string' || !tokenMatches(supplied, expected)) {
    throw new AppError('Credencial administrativa inválida.', 'UNAUTHORIZED', 401);
  }
}

function adminSessionSignature(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(`meqe-admin-session:${payload}`).digest('base64url');
}

export async function createAdminSessionCookie(): Promise<string> {
  const secret = getAdminSecret();
  const expiresAt = Math.floor(Date.now() / 1_000) + 60 * 60;
  const nonce = randomBytes(16).toString('base64url');
  const payload = `${expiresAt}.${nonce}`;
  const value = `${payload}.${adminSessionSignature(payload, secret)}`;
  await query(
    'INSERT INTO cinema_admin_sessions (nonce, expires_at) VALUES ($1, to_timestamp($2)) ON CONFLICT (nonce) DO NOTHING',
    [nonce, expiresAt],
  );
  await query("DELETE FROM cinema_admin_sessions WHERE expires_at < NOW() - INTERVAL '1 day'");
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `meqe_admin=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=3600${secure}`;
}

export function clearAdminSessionCookie(): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `meqe_admin=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
}

function adminSessionCookie(request: Request): string | undefined {
  return request.headers.get('cookie')
    ?.split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith('meqe_admin='))
    ?.slice('meqe_admin='.length);
}

async function verifyAdminSession(request: Request, secret: string): Promise<boolean> {
  const cookie = adminSessionCookie(request);
  if (!cookie) return false;

  const [expiresAtText, nonce, signature, extra] = cookie.split('.');
  const expiresAt = Number(expiresAtText);
  if (extra !== undefined || !/^\d+$/.test(expiresAtText ?? '') || !nonce || !signature || expiresAt <= Date.now() / 1_000) {
    return false;
  }

  const payload = `${expiresAtText}.${nonce}`;
  if (!tokenMatches(signature, adminSessionSignature(payload, secret))) return false;

  // A sessão vale só enquanto o nonce estiver ativo no banco (revogável no logout).
  const active = await query<{ active: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM cinema_admin_sessions
       WHERE nonce = $1 AND revoked_at IS NULL AND expires_at > NOW()
     ) AS active`,
    [nonce],
  );
  return active.rows[0]?.active === true;
}

export async function revokeAdminSession(request: Request): Promise<void> {
  const nonce = adminSessionCookie(request)?.split('.')[1];
  if (!nonce) return;
  await query('UPDATE cinema_admin_sessions SET revoked_at = NOW() WHERE nonce = $1 AND revoked_at IS NULL', [nonce]);
}

export async function verifyAdminToken(request: Request): Promise<'bearer' | 'session'> {
  const expected = getAdminSecret();
  const supplied = request.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (supplied) {
    if (tokenMatches(supplied, expected)) return 'bearer';
    throw new AppError('Acesso administrativo necessário.', 'UNAUTHORIZED', 401);
  }
  if (await verifyAdminSession(request, expected)) return 'session';
  throw new AppError('Acesso administrativo necessário.', 'UNAUTHORIZED', 401);
}

/**
 * Limita tentativas por identidade (hash da origem com prefixo de contexto, ex.: "conta:")
 * numa janela fixa de 15 minutos, persistida no banco. Usado no login administrativo,
 * no login/cadastro de contas e na troca de senha.
 */
export async function enforceAuthRateLimit(identity: string, limit = 5): Promise<void> {
  if (process.env.NODE_ENV === 'development' && process.env.MEQE_DEV_LAN !== '1') return;
  const bucketMs = 15 * 60 * 1_000;
  const windowStart = new Date(Math.floor(Date.now() / bucketMs) * bucketMs).toISOString();
  const result = await query<{ attempt_count: number }>(`
    INSERT INTO cinema_admin_login_rate_limits (ip_hash, window_start, attempt_count)
    VALUES ($1, $2, 1)
    ON CONFLICT (ip_hash, window_start) DO UPDATE
      SET attempt_count = cinema_admin_login_rate_limits.attempt_count + 1
    RETURNING attempt_count
  `, [identity, windowStart]);
  await query(
    `DELETE FROM cinema_admin_login_rate_limits
     WHERE window_start < NOW() - INTERVAL '24 hours'`,
  );
  if (result.rows[0].attempt_count > limit) {
    throw new AppError('Muitas tentativas de acesso. Tente novamente em alguns minutos.', 'RATE_LIMITED', 429);
  }
}

export async function parseJsonBody(request: Request, maxBytes = 12_000): Promise<unknown> {
  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const contentLength = request.headers.get('content-length');
  if (contentType !== 'application/json') {
    throw new AppError('Formato ou tamanho da solicitação inválido.', 'INVALID_REQUEST', 400);
  }
  if (contentLength !== null && (!/^\d+$/.test(contentLength) || Number(contentLength) > maxBytes)) {
    throw new AppError('A solicitação excede o tamanho permitido.', 'INVALID_REQUEST', 413);
  }

  const reader = request.body?.getReader();
  if (!reader) throw new AppError('O corpo da solicitação está vazio.', 'INVALID_REQUEST', 400);
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new AppError('A solicitação excede o tamanho permitido.', 'INVALID_REQUEST', 413);
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Não foi possível ler o corpo da solicitação.', 'INVALID_REQUEST', 400);
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return JSON.parse(raw) as unknown;
  } catch {
    throw new AppError('O conteúdo da solicitação não é um JSON válido.', 'INVALID_REQUEST', 400);
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof AppError) {
    return Response.json(
      { error: error.code, message: error.message },
      { status: error.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  console.error('[api] An unexpected request failure occurred.');
  return Response.json(
    { error: 'INTERNAL_ERROR', message: 'Não foi possível concluir a solicitação.' },
    { status: 500, headers: { 'Cache-Control': 'no-store' } },
  );
}

export function jsonResponse(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
