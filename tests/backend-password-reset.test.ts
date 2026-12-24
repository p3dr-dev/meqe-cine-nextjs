import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {authTokenTtlMs, generateAuthToken, hashAuthToken, normalizeEmail, PASSWORD_RESET_TTL_MS, EMAIL_VERIFY_TTL_MS} from '../lib/shared/auth-tokens';
import {fakeEmailOutboxPath, fakePasswordResetEmailAdapter, getPasswordResetEmailAdapter, passwordResetLink} from '../lib/server/email';
import {AppError} from '../lib/server/errors';

const USER_ID = '11111111-1111-1111-1111-111111111111';

test('RT-01/06: token 43 chars base64url, hash sha256 hex da string exata, TTLs 30min/7d', () => {
  const token = generateAuthToken();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(generateAuthToken(), token);
  assert.equal(hashAuthToken('abc'), createHash('sha256').update('abc', 'utf8').digest('hex'));
  assert.equal(authTokenTtlMs('password_reset'), PASSWORD_RESET_TTL_MS);
  assert.equal(PASSWORD_RESET_TTL_MS, 30 * 60_000);
  assert.equal(EMAIL_VERIFY_TTL_MS, 7 * 24 * 3_600_000);
  assert.equal(normalizeEmail('  Maria@Example.COM '), 'maria@example.com');
  assert.equal(normalizeEmail(42), '');
});

test('RT-01/02: link de reset poe o token no fragmento, nunca na query', () => {
  const previous = process.env.APP_BASE_URL;
  delete process.env.APP_BASE_URL;
  try {
    const link = passwordResetLink('TOK');
    assert.equal(link, '/redefinir#t=TOK');
    assert.equal(link.includes('?t='), false);
    process.env.APP_BASE_URL = 'https://cine.example.com/app';
    assert.equal(passwordResetLink('TOK'), 'https://cine.example.com/redefinir#t=TOK');
  } finally {
    if (previous === undefined) delete process.env.APP_BASE_URL; else process.env.APP_BASE_URL = previous;
  }
});

test('RT-10: fake de e-mail so fora de producao (fail-closed em production)', async () => {
  const previous = process.env.NODE_ENV;
  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    assert.throws(
      () => getPasswordResetEmailAdapter(),
      (error: unknown) => error instanceof AppError && error.code === 'APP_NOT_CONFIGURED',
    );
    (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
    const adapter = getPasswordResetEmailAdapter();
    await adapter.sendPasswordReset({email: 'maria@example.com', resetUrl: '/redefinir#t=x'});
    assert.equal(fakePasswordResetEmailAdapter.sent.at(-1)?.resetUrl, '/redefinir#t=x');
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = previous;
  }
});

function authSql(constName: string): string {
  const source = readFileSync(new URL('../lib/server/auth-tokens.ts', import.meta.url), 'utf8');
  const marker = source.indexOf(constName);
  const start = source.indexOf('`', marker);
  const end = source.indexOf('`', start + 1);
  assert.ok(marker >= 0 && start >= 0 && end > start, 'SQL ' + constName + ' nao encontrado');
  return source.slice(start + 1, end);
}

async function fixtureDb() {
  const db = new PGlite();
  await db.query('CREATE TABLE cinema_orders (id UUID PRIMARY KEY)');
  await db.exec(readFileSync(new URL('../database/migrations/0006_accounts.sql', import.meta.url), 'utf8'));
  await db.exec(readFileSync(new URL('../database/migrations/0011_auth_tokens.sql', import.meta.url), 'utf8'));
  await db.query(
    'INSERT INTO cinema_users (id, email, name, phone, password_hash, role) VALUES ($1, $2, $3, $4, $5, $6)',
    [USER_ID, 'maria@example.com', 'Maria Silva', '14999999999', 'scrypt$antigo', 'customer'],
  );
  await db.query(
    "INSERT INTO cinema_user_sessions (nonce, user_id, expires_at) VALUES ('n1', $1, NOW() + INTERVAL '1 hour'), ('n2', $1, NOW() + INTERVAL '1 hour')",
    [USER_ID],
  );
  return db;
}

async function issue(db: PGlite, purpose: 'password_reset' | 'email_verify'): Promise<string> {
  const raw = generateAuthToken();
  const expiresAt = new Date(Date.now() + authTokenTtlMs(purpose));
  await db.transaction(async (tx) => {
    await tx.query(authSql('PURGE_EXPIRED_AUTH_TOKENS_SQL'));
    await tx.query(authSql('PURGE_OLD_AUTH_TOKEN_EVENTS_SQL'));
    await tx.query(authSql('SUPERSEDE_USER_TOKENS_SQL'), [USER_ID, purpose]);
    await tx.query(authSql('INSERT_AUTH_TOKEN_SQL'), [USER_ID, purpose, hashAuthToken(raw), expiresAt]);
  });
  return raw;
}

async function consume(db: PGlite, raw: string, purpose: string): Promise<string | null> {
  const result = await db.query<{user_id: string}>(authSql('CONSUME_AUTH_TOKEN_SQL'), [hashAuthToken(raw), purpose]);
  return result.rows[0]?.user_id ?? null;
}

test('CA-2/E4: novo pedido supersede o anterior; consumo e de uso unico', async () => {
  const db = await fixtureDb();
  try {
    const first = await issue(db, 'password_reset');
    const second = await issue(db, 'password_reset');
    assert.equal(await consume(db, first, 'password_reset'), null);
    assert.equal(await consume(db, second, 'password_reset'), USER_ID);
    assert.equal(await consume(db, second, 'password_reset'), null);
  } finally { await db.close(); }
});

test('CA-2/E6: finalidade cruzada nao consome (reset nao verifica e vice-versa)', async () => {
  const db = await fixtureDb();
  try {
    const verifyToken = await issue(db, 'email_verify');
    const resetToken = await issue(db, 'password_reset');
    assert.equal(await consume(db, verifyToken, 'password_reset'), null);
    assert.equal(await consume(db, resetToken, 'email_verify'), null);
    assert.equal(await consume(db, verifyToken, 'email_verify'), USER_ID);
  } finally { await db.close(); }
});

test('CA-2/RT-12: token expirado e como inexistente; purge remove >30d apos expirar na emissao', async () => {
  const db = await fixtureDb();
  try {
    const expired = generateAuthToken();
    await db.query(authSql('INSERT_AUTH_TOKEN_SQL'), [USER_ID, 'password_reset', hashAuthToken(expired), new Date(Date.now() - 3_600_000)]);
    assert.equal(await consume(db, expired, 'password_reset'), null);
    await db.query(
      authSql('INSERT_AUTH_TOKEN_SQL'),
      [USER_ID, 'password_reset', hashAuthToken(generateAuthToken()), new Date(Date.now() - 31 * 24 * 3_600_000)],
    );
    await db.query(
      "INSERT INTO cinema_auth_token_events (user_id, action, created_at) VALUES ($1, 'reset_invalid', NOW() - INTERVAL '13 months'), ($1, 'reset_completed', NOW() - INTERVAL '1 day')",
      [USER_ID],
    );
    await issue(db, 'password_reset');
    const oldEvents = await db.query<{n: string}>(
      "SELECT COUNT(*) AS n FROM cinema_auth_token_events WHERE created_at < NOW() - INTERVAL '12 months'",
    );
    assert.equal(Number(oldEvents.rows[0].n), 0);
    const left = await db.query<{n: string}>(
      "SELECT COUNT(*) AS n FROM cinema_auth_tokens WHERE expires_at < NOW() - INTERVAL '30 days'",
    );
    assert.equal(Number(left.rows[0].n), 0);
  } finally { await db.close(); }
});

test('CA-3/E7: conclusao do reset troca senha, revoga todas as sessoes, verifica e invalida irmaos (tx)', async () => {
  const db = await fixtureDb();
  try {
    const verifyToken = await issue(db, 'email_verify');
    const resetToken = await issue(db, 'password_reset');
    await db.transaction(async (tx) => {
      const consumed = await tx.query<{user_id: string}>(
        authSql('CONSUME_AUTH_TOKEN_SQL'), [hashAuthToken(resetToken), 'password_reset'],
      );
      assert.equal(consumed.rows[0]?.user_id, USER_ID);
      await tx.query('SELECT id FROM cinema_users WHERE id = $1 FOR UPDATE', [USER_ID]);
      await tx.query(
        'UPDATE cinema_users SET password_hash = $2, email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = $1',
        [USER_ID, 'scrypt$novo'],
      );
      await tx.query(authSql('INVALIDATE_USER_TOKENS_SQL'), [USER_ID]);
      await tx.query(
        'UPDATE cinema_user_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL', [USER_ID],
      );
      await tx.query(authSql('RECORD_AUTH_TOKEN_EVENT_SQL'), [USER_ID, 'reset_completed']);
    });
    const user = await db.query<{password_hash: string; email_verified_at: string | null}>(
      'SELECT password_hash, email_verified_at FROM cinema_users WHERE id = $1', [USER_ID],
    );
    assert.equal(user.rows[0].password_hash, 'scrypt$novo');
    assert.ok(user.rows[0].email_verified_at);
    const sessions = await db.query<{n: string}>(
      'SELECT COUNT(*) AS n FROM cinema_user_sessions WHERE user_id = $1 AND revoked_at IS NOT NULL', [USER_ID],
    );
    assert.equal(Number(sessions.rows[0].n), 2);
    assert.equal(await consume(db, verifyToken, 'email_verify'), null);
    const events = await db.query<{action: string}>(authSql('RECORD_AUTH_TOKEN_EVENT_SQL').replace('INSERT', 'SELECT user_id, action FROM cinema_auth_token_events WHERE user_id = $1 LIMIT 0') ? 'SELECT action FROM cinema_auth_token_events' : 'SELECT 1');
    assert.deepEqual(events.rows.map((row) => row.action), ['reset_completed']);
  } finally { await db.close(); }
});

test('CA-11/RT-09: tabela de eventos nao tem coluna de e-mail/token/senha', async () => {
  const db = await fixtureDb();
  try {
    const columns = await db.query<{column_name: string}>(
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'cinema_auth_token_events'",
    );
    const names = columns.rows.map((row) => row.column_name);
    assert.deepEqual(names.sort(), ['action', 'created_at', 'id', 'user_id']);
  } finally { await db.close(); }
});

test('CA-1/E1-E2 estrutura: solicitar nao faz lookup na rota e responde generico unico pos-enqueue', () => {
  const route = readFileSync(new URL('../app/api/auth/recuperacao-senha/route.ts', import.meta.url), 'utf8');
  assert.ok(route.includes('Se o e-mail estiver cadastrado, enviamos as instruções.'));
  assert.ok(route.includes('setImmediate'));
  assert.equal(route.includes('cinema_users'), false);
  assert.equal(route.includes('Conta não encontrada'), false);
  const conclusion = readFileSync(new URL('../app/api/auth/redefinir-senha/route.ts', import.meta.url), 'utf8');
  assert.ok(conclusion.includes('Este link não está mais válido. Peça um novo.'));
  assert.ok(conclusion.indexOf('A nova senha deve ter de 8 a 200 caracteres.') < conclusion.indexOf('completePasswordReset(token'));
  assert.ok(conclusion.indexOf('As senhas não conferem.') < conclusion.indexOf('completePasswordReset(token'));
});
test('outbox fake dev (E2E Fatia 2): JSONL legivel fora de producao; em producao o fake falha e nada grava', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'meqe-fake-outbox-'));
  const file = join(dir, 'outbox.jsonl');
  const env = process.env as Record<string, string | undefined>;
  const prevOutbox = env.MEQE_FAKE_EMAIL_OUTBOX;
  const prevNodeEnv = env.NODE_ENV;
  try {
    env.MEQE_FAKE_EMAIL_OUTBOX = file;
    env.NODE_ENV = 'development';
    assert.equal(fakeEmailOutboxPath(), resolve(file));
    const adapter = getPasswordResetEmailAdapter();
    await adapter.sendPasswordReset({email: 'qa@example.com', resetUrl: '/redefinir#t=TOKQA'});
    const lines = readFileSync(file, 'utf8').trim().split('\n');
    const parsed = JSON.parse(lines.at(-1) ?? '') as {email: string; resetUrl: string; at: string};
    assert.equal(parsed.email, 'qa@example.com');
    assert.ok(parsed.resetUrl.includes('#t=TOKQA'));
    assert.equal(typeof parsed.at, 'string');
    env.NODE_ENV = 'production';
    const before = readFileSync(file, 'utf8');
    await assert.rejects(
      () => adapter.sendPasswordReset({email: 'qa@example.com', resetUrl: '/redefinir#t=OUTRO'}),
      (error: unknown) => error instanceof AppError && error.code === 'APP_NOT_CONFIGURED',
    );
    assert.equal(readFileSync(file, 'utf8'), before);
  } finally {
    env.NODE_ENV = prevNodeEnv;
    if (prevOutbox === undefined) delete env.MEQE_FAKE_EMAIL_OUTBOX; else env.MEQE_FAKE_EMAIL_OUTBOX = prevOutbox;
    rmSync(dir, {recursive: true, force: true});
  }
});

