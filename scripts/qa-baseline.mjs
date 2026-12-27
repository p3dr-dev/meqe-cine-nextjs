#!/usr/bin/env node
/**
 * Linha de base completa da QA em ambiente ISOLADO:
 * banco .local-db-qa-e2e (porta 54331), app 3102 — nunca toca a porta 3000.
 * Sobe o servidor de producao local (serve-local), roda em sequencia
 * e2e -> ui-check -> responsive-check contra ele e encerra tudo ao final.
 *
 * Uso: npm run build:local && node scripts/qa-baseline.mjs
 * (exit 1 se qualquer etapa falhar; limpa banco temporario e wrapper)
 */
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { connect } from 'node:net';

const ROOT = process.cwd();
const APP_PORT = 3102;
const DB_PORT = 54331;
const BASE = 'http://localhost:' + APP_PORT;
const DB_DIR = '.local-db-qa-e2e';
const WRAPPER = '.qa-baseline-server.cmd';
const TOKEN = 'qa-baseline-admin-token-000000000000';
const DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:' + DB_PORT + '/postgres';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function portFree(port) {
  return new Promise((resolve) => {
    const socket = connect({ port, host: '127.0.0.1' });
    socket.once('connect', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => resolve(true));
  });
}

function runStep(label, script) {
  console.log('\n===== ' + label + ' (node ' + script + ') =====');
  const result = spawnSync(process.execPath, [script], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {
      ...process.env,
      E2E_BASE_URL: BASE,
      APP_BASE_URL: BASE,
      DATABASE_URL,
      CINEMA_ADMIN_TOKEN: TOKEN,
    },
  });
  const out = (result.stdout ?? '') + (result.stderr ?? '');
  const lines = out.split(/\r?\n/);
  const sum = lines.filter((l) => /^(PASS|FAIL|OVERFLOW|RESULTADO|RESUMO)/.test(l.trim()));
  for (const line of sum) console.log(line);
  const tail = lines.filter(Boolean).slice(-3).join(' | ');
  console.log('>>> ' + label + ': exit=' + result.status + (tail ? ' | ' + tail.slice(0, 300) : ''));
  return result.status ?? 1;
}

async function main() {
  for (const [port, label] of [[APP_PORT, 'app'], [DB_PORT, 'banco']]) {
    if (!(await portFree(port))) throw new Error('Porta ' + port + ' (' + label + ') ja esta em uso; encerre antes de rodar.');
  }
  writeFileSync(
    WRAPPER,
    '@echo off\r\n' +
      'cd /d "%~dp0"\r\n' +
      'node_modules\\.bin\\pglite-server.cmd --db=./' + DB_DIR + ' --port=' + DB_PORT +
      ' --max-connections 5 --run "node scripts/serve-local.mjs" --include-database-url\r\n',
  );
  const server = spawn('cmd.exe', ['/c', WRAPPER], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(APP_PORT),
      APP_BASE_URL: BASE,
      CINEMA_ADMIN_TOKEN: TOKEN,
      RATE_LIMIT_SECRET: 'qa-baseline-rate-limit-secret-0000000',
      PGPOOL_MAX: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let log = '';
  server.stdout.on('data', (chunk) => { log += chunk; });
  server.stderr.on('data', (chunk) => { log += chunk; });

  const codes = [];
  try {
    let up = false;
    for (let i = 0; i < 90; i += 1) {
      try {
        const response = await fetch(BASE + '/');
        if (response.ok) { up = true; break; }
      } catch { /* subindo */ }
      await sleep(1000);
    }
    if (!up) throw new Error('servidor nao subiu: ' + log.slice(-800));
    console.log('Servidor isolado no ar em ' + BASE + ' (banco ' + DB_DIR + ':' + DB_PORT + ')');
    const wanted = (process.env.QA_STEPS ?? 'e2e,ui,responsive').split(',').map((s) => s.trim().toLowerCase());
    const steps = [
      ['e2e', 'E2E', 'scripts/e2e.mjs'],
      ['ui', 'UI', 'scripts/ui-check.mjs'],
      ['responsive', 'RESPONSIVE', 'scripts/responsive-check.mjs'],
    ].filter(([key]) => wanted.includes(key));
    for (const [, label, script] of steps) codes.push(runStep(label, script));
    // JANELA INVERTIDA (CEO tick): hold DEPOIS das etapas — o servidor fica no ar com os
    // dados gerados (compras/eventos) para UX/Dados/Growth se acoplarem, e so entao fecha.
    const holdMs = Number(process.env.QA_HOLD_MS ?? 0);
    if (holdMs > 0) {
      console.log('JANELA INTERATIVA 3102 ABERTA (pos-steps) em ' + new Date().toISOString() + ' por ' + Math.round(holdMs / 60000) + ' min (capturas/runbook UX)');
      await sleep(holdMs);
      console.log('JANELA INTERATIVA 3102 FECHADA em ' + new Date().toISOString());
    }
  } finally {
    spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    await sleep(1000);
    if (!process.env.QA_KEEP_DB) await rm(DB_DIR, { recursive: true, force: true }).catch(() => undefined);
    await rm(WRAPPER, { force: true }).catch(() => undefined);
    // BUG-QA-05: nao deixar arvores dev/ stale (tipos gerados efemeros envenenam o tsc via include).
    // So limpa se a porta 3000 NAO estiver escutando (dev server externo protegido nunca e tocado).
    if (await portFree(3000)) {
      await rm('.next-pglite/dev', { recursive: true, force: true }).catch(() => undefined);
      await rm('.next/dev', { recursive: true, force: true }).catch(() => undefined);
    }
  }
  const failed = codes.filter((c) => c !== 0).length;
  console.log('\nRESULTADO QA-BASELINE: ' + (codes.length - failed) + '/' + codes.length + ' etapas verdes (exit codes: ' + codes.join(', ') + ')');
  process.exitCode = failed ? 1 : 0;
}

main().catch((error) => {
  console.error('ERRO: ' + String(error).slice(0, 600));
  process.exitCode = 1;
});
