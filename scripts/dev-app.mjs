import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { hostname, networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import nextEnv from '@next/env';
import pg from 'pg';

const { Pool } = pg;
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd(), true);
process.env.NODE_ENV = 'development';
process.env.MEQE_LOCAL_PGLITE = '1';
process.env.MEQE_DEV_LAN = '1';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('O banco local não iniciou. Execute a aplicação com npm run dev.');
}

const databaseUrl = new URL(connectionString);
if (!['localhost', '127.0.0.1', '[::1]'].includes(databaseUrl.hostname)) {
  throw new Error('O modo npm run dev aceita apenas o banco local PGlite.');
}

process.env.MIGRATION_DATABASE_URL = connectionString;
process.env.PGPOOL_MAX = '1';
const generatedAdminToken = !process.env.CINEMA_ADMIN_TOKEN || process.env.CINEMA_ADMIN_TOKEN.startsWith('replace-with-');
if (generatedAdminToken) process.env.CINEMA_ADMIN_TOKEN = randomBytes(32).toString('base64url');

function isPortAvailable(port) {
  return new Promise((resolvePort) => {
    const server = createServer();
    server.once('error', () => resolvePort(false));
    server.listen(port, '0.0.0.0', () => server.close(() => resolvePort(true)));
  });
}

async function findDevelopmentPort(preferredPort) {
  for (let port = preferredPort; port < preferredPort + 20 && port < 65_535; port += 1) {
    if (await isPortAvailable(port)) return port;
  }
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '0.0.0.0', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        reject(new Error('Não foi possível selecionar uma porta local.'));
        return;
      }
      server.close((error) => error ? reject(error) : resolvePort(address.port));
    });
  });
}
if (!process.env.RATE_LIMIT_SECRET || process.env.RATE_LIMIT_SECRET.startsWith('replace-with-')) {
  process.env.RATE_LIMIT_SECRET = randomBytes(32).toString('base64url');
}

function runNodeScript(scriptPath) {
  return new Promise((resolveExit, reject) => {
    const child = spawn(process.execPath, [resolve(scriptPath)], {
      cwd: process.cwd(),
      env: process.env,
      stdio: 'inherit',
    });
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) resolveExit();
      else reject(new Error(`${scriptPath} encerrou com código ${code ?? 'desconhecido'}.`));
    });
  });
}

await runNodeScript('scripts/migrate.mjs');

const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 5_000 });
try {
  const existing = await pool.query('SELECT 1 FROM cinema_screenings LIMIT 1');
  if (!existing.rowCount) {
    const startsAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1_000);
    startsAt.setUTCHours(23, 0, 0, 0);
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(startsAt);
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    const screeningId = `${values.day}-${values.month}-${values.year}-${values.hour}h${values.minute}`;
    await pool.query(
      `INSERT INTO cinema_screenings (id, title, starts_at, seat_capacity, sales_enabled)
       VALUES ($1, 'Sessão de demonstração (local)', $2, 60, TRUE)
       ON CONFLICT (id) DO NOTHING`,
      [screeningId, startsAt.toISOString()],
    );
    const seats = Array.from({ length: 6 }, (_, row) =>
      Array.from({ length: 10 }, (_, column) => `${String.fromCharCode(65 + row)}${column + 1}`),
    ).flat();
    await pool.query(
      `INSERT INTO cinema_seats (screening_id, seat_code)
       SELECT $1, supplied.seat_code FROM UNNEST($2::TEXT[]) AS supplied(seat_code)
       ON CONFLICT (screening_id, seat_code) DO NOTHING`,
      [screeningId, seats],
    );
    console.log('Sessão demonstrativa local criada com vendas abertas apenas no PGlite local.');
  }
} finally {
  await pool.end();
}

const nextCli = resolve('node_modules/next/dist/bin/next');
const preferredPort = Number(process.env.PORT);
const port = await findDevelopmentPort(Number.isInteger(preferredPort) && preferredPort >= 1 && preferredPort <= 65_535 ? preferredPort : 3000);
process.env.PORT = String(port);
process.env.APP_BASE_URL ||= `http://localhost:${port}`;
const networkHosts = Object.values(networkInterfaces())
  .flatMap((interfaces) => interfaces ?? [])
  .filter((entry) => !entry.internal && entry.family === 'IPv4')
  .map((entry) => entry.address);
process.env.MEQE_DEV_ALLOWED_HOSTS = [...new Set([
  'localhost', '127.0.0.1', '0.0.0.0', hostname().toLowerCase(), ...networkHosts,
  ...(process.env.MEQE_EXTRA_ALLOWED_HOSTS ?? '').split(',').map((host) => host.trim().toLowerCase()).filter(Boolean),
])].join(',');
process.env.MEQE_EXTRA_ALLOWED_HOSTS = [
  ...(process.env.MEQE_EXTRA_ALLOWED_HOSTS ?? '').split(',').map((host) => host.trim()).filter(Boolean),
  ...networkHosts,
].join(',');

console.log(`Acesso na rede local: ${(networkHosts.length ? networkHosts : [hostname()]).map((host) => `http://${host}:${port}`).join(' | ')}`);
if (generatedAdminToken) console.log(`Token administrativo de desenvolvimento: ${process.env.CINEMA_ADMIN_TOKEN}`);
else console.log('Token administrativo obtido de CINEMA_ADMIN_TOKEN.');

const next = spawn(process.execPath, [nextCli, 'dev', '--hostname', '0.0.0.0', '--port', String(port)], {
  cwd: process.cwd(),
  env: process.env,
  stdio: 'inherit',
});

const forwardSignal = (signal) => {
  if (!next.killed) next.kill(signal);
};
process.on('SIGINT', forwardSignal);
process.on('SIGTERM', forwardSignal);
const [exitCode, signal] = await once(next, 'exit');
process.off('SIGINT', forwardSignal);
process.off('SIGTERM', forwardSignal);
process.exitCode = typeof exitCode === 'number' ? exitCode : signal === 'SIGINT' || signal === 'SIGTERM' ? 0 : 1;
