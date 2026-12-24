/**
 * Comprova o modo offline do PWA de ponta a ponta:
 * 1. sobe o servidor de produção local numa porta isolada;
 * 2. abre o site no Edge (Chromium) e espera o service worker assumir;
 * 3. corta a rede da página;
 * 4. recarrega e confirma que a página abre do cache;
 * 5. encerra o servidor e limpa o banco temporário.
 *
 * Uso: npm run build:local && npm run test:offline
 */
import { execSync, spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const PORT = Number(process.env.OFFLINE_PORT ?? 3101);
const BASE = 'http://localhost:' + PORT;
const DB_DIR = process.env.OFFLINE_DB_DIR ?? '.local-db-offline';
const DB_PORT = Number(process.env.OFFLINE_DB_PORT ?? 54330);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const results = [];
function check(name, ok, proof) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + ' | ' + proof);
}

// Wrapper sem escapes: o cmd roda o pglite-server com o banco isolado.
const wrapper = '.offline-server.cmd';
writeFileSync(
  wrapper,
  '@echo off\r\n' +
    'cd /d "%~dp0"\r\n' +
    'node_modules\\.bin\\pglite-server.cmd --db=./' + DB_DIR + ' --port=' + DB_PORT + ' --run "node scripts/serve-local.mjs" --include-database-url\r\n',
);
const server = spawn('cmd.exe', ['/c', wrapper], {
  env: {
    ...process.env,
    PORT: String(PORT),
    NODE_ENV: 'production',
    CINEMA_ADMIN_TOKEN: 'offline-check-admin-token-32-bytes-long!',
    RATE_LIMIT_SECRET: 'offline-check-rate-limit-secret-32-bytes!',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
});
let serverLog = '';
server.stdout.on('data', (chunk) => { serverLog += chunk; });
server.stderr.on('data', (chunk) => { serverLog += chunk; });

async function waitForServer() {
  for (let i = 0; i < 120; i += 1) {
    try {
      const response = await fetch(BASE + '/');
      if (response.ok) return true;
    } catch {
      // ainda subindo
    }
    await sleep(1000);
  }
  return false;
}

let browser;
try {
  const up = await waitForServer();
  check('Servidor de produção local responde', up, BASE);
  if (!up) throw new Error('servidor não subiu: ' + serverLog.slice(-500));

  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(BASE + '/', { waitUntil: 'load' });

  const sw = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    return { active: !!reg.active, scope: reg.scope, caches: keys };
  });
  check('Service worker ativo com cache', sw.active && sw.caches.length > 0, JSON.stringify(sw));

  await context.setOffline(true);
  const offlineBefore = await page.evaluate(() => navigator.onLine);
  await page.reload({ waitUntil: 'load' });
  const offlinePage = await page.evaluate(() => ({
    title: document.title,
    h1: (document.querySelector('h1') || {}).textContent || '',
    online: navigator.onLine,
  }));
  check(
    'Página abre do cache sem rede',
    offlineBefore === false && offlinePage.online === false && offlinePage.title.includes('Meqe Cine') && offlinePage.h1.length > 0,
    JSON.stringify(offlinePage),
  );

  await context.setOffline(false);
  const onlineAgain = await page.evaluate(() => navigator.onLine);
  check('Rede volta a funcionar', onlineAgain === true, 'navigator.onLine=' + onlineAgain);
} catch (error) {
  check('Execução sem exceções', false, String(error).slice(0, 300));
} finally {
  if (browser) await browser.close();
  try { execSync('taskkill /PID ' + server.pid + ' /T /F', { stdio: 'ignore' }); } catch { /* já encerrado */ }
  await sleep(1000);
  await rm(DB_DIR, { recursive: true, force: true }).catch(() => undefined);
  await rm(wrapper, { force: true }).catch(() => undefined);
}

const failed = results.filter((item) => !item.ok).length;
console.log('\nRESULTADO: ' + (results.length - failed) + '/' + results.length + ' verificações passaram' + (failed ? ' — ' + failed + ' FALHARAM' : ' — TUDO OK'));
process.exitCode = failed ? 1 : 0;
