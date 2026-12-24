#!/usr/bin/env node
// Sonda efemera de GET /api/health (DevOps/SRE) - nunca usa a porta 3000 externa.
// Sobe copia isolada de .local-db (porta de teste) + dev-app na porta de teste (>3100),
// sonda /api/health (contrato A): fase 200 ok com o banco da copia no ar; fase 503
// degraded apos encerrar SO o PGlite da copia. Encerra tudo que abriu e remove a copia.
// Uso: node scripts/health-check-ephemeral.mjs [--port 3101] [--db-port 54329] [--keep]
// Loop de saude manual/ciclo: rode este script e o ops-status; agendamento no Windows exige ordem escrita do CEO.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, rm } from 'node:fs/promises';
import { connect, createServer } from 'node:net';
import { basename, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const isWin = process.platform === 'win32';
const argv = process.argv.slice(2);
const valueOf = (flag, fallback) => {
  const i = argv.indexOf(flag);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const keep = argv.includes('--keep');
const appPort = Number(valueOf('--port', '3101'));
const dbPort = Number(valueOf('--db-port', '54329'));
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const copyDir = join(root, '.local-db-healthtest-' + stamp);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sanitize = (t) => String(t)
  .replace(/postgresql:\/\/[^@\s'"]+@/gi, 'postgresql://***@')
  .replace(/(TOKEN|SECRET)[^\n]*/gi, '$1=***')
  .slice(-3000);

for (const [port, flag] of [[appPort, '--port'], [dbPort, '--db-port']]) {
  if (!Number.isInteger(port) || port < 3100 || port > 65535 || port === 3000 || port === 54328) {
    console.error(flag + ' invalido: ' + port + ' (use porta de teste >= 3100, nunca 3000/54328).');
    process.exit(2);
  }
}
if (appPort === dbPort) { console.error('--port e --db-port nao podem ser iguais.'); process.exit(2); }

function tcp(port) {
  return new Promise((done) => {
    const s = connect({ host: '127.0.0.1', port });
    const fin = (ok) => { s.destroy(); done(ok); };
    s.setTimeout(1500, () => fin(false));
    s.once('connect', () => fin(true));
    s.once('error', () => fin(false));
  });
}
function portFree(port) {
  return new Promise((done) => {
    const srv = createServer();
    srv.once('error', () => done(false));
    srv.listen(port, '127.0.0.1', () => srv.close(() => done(true)));
  });
}
async function waitFree(port, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await portFree(port)) return true; await sleep(500); }
  return portFree(port);
}
function killTree(child) {
  if (!child || child.exitCode !== null) return;
  if (isWin && child.pid) {
    const k = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true });
    k.on('error', () => {});
  } else { try { child.kill('SIGTERM'); } catch { /* ja encerrado */ } }
}

let dbChild = null;
let appChild = null;
let result = { ok: false, stage: 'init' };
const port3000AtStart = await tcp(3000);
console.log('PRECHECK porta3000_ocupada=' + port3000AtStart + ' dbPort_livre=' + (await portFree(dbPort)) + ' appPort_livre=' + (await portFree(appPort)));

try {
  if (!(await portFree(dbPort)) || !(await portFree(appPort))) throw new Error('porta de teste ocupada; abortando sem tocar em nada');
  if (!existsSync(join(root, 'scripts', 'dev-app.mjs')) || !existsSync(join(root, '.local-db'))) throw new Error('.local-db ou scripts/dev-app.mjs nao encontrado na raiz do projeto');
  result.stage = 'copia-db';
  await cp(join(root, '.local-db'), copyDir, { recursive: true });
  console.log('COPIA isolada criada: ' + basename(copyDir));

  result.stage = 'pglite-copia';
  const bin = join(root, 'node_modules', '.bin', isWin ? 'pglite-server.cmd' : 'pglite-server');
  const serverArgs = ['--db=' + copyDir, '--port=' + dbPort, '--max-connections', '5', '--include-database-url'];
  dbChild = isWin
    ? spawn(bin, serverArgs, { cwd: root, shell: true, windowsHide: true })
    : spawn(bin, serverArgs, { cwd: root, windowsHide: true });
  let dbOut = '';
  dbChild.stdout.on('data', (c) => { dbOut += c; });
  dbChild.stderr.on('data', (c) => { dbOut += c; });
  const dbDeadline = Date.now() + 90_000;
  while (Date.now() < dbDeadline && !(await tcp(dbPort))) {
    if (dbChild.exitCode !== null) throw new Error('pglite da copia encerrou cedo: ' + sanitize(dbOut));
    await sleep(500);
  }
  if (!(await tcp(dbPort))) throw new Error('pglite da copia nao abriu a porta ' + dbPort + ': ' + sanitize(dbOut));
  const match = dbOut.match(/postgresql:\/\/[^\s'"]+/i);
  const dbUrl = match ? match[0].replace(/[.,;]+$/, '') : 'postgresql://postgres:postgres@127.0.0.1:' + dbPort + '/postgres';
  console.log('PGLITE_COPIA porta=' + dbPort + ' pid=' + dbChild.pid);

  result.stage = 'dev-app';
  appChild = spawn(process.execPath, [join(root, 'scripts', 'dev-app.mjs')], {
    cwd: root,
    env: { ...process.env, DATABASE_URL: dbUrl, PORT: String(appPort) },
    windowsHide: true,
  });
  let appOut = '';
  appChild.stdout.on('data', (c) => { appOut += c; });
  appChild.stderr.on('data', (c) => { appOut += c; });
  console.log('DEVAPP pid=' + appChild.pid + ' PORT=' + appPort);

  result.stage = 'poll-health';
  const deadline = Date.now() + 180_000;
  let last = '';
  while (Date.now() < deadline) {
    if (appChild.exitCode !== null) throw new Error('dev-app encerrou (codigo ' + appChild.exitCode + '): ' + sanitize(appOut));
    if (!port3000AtStart && (await tcp(3000))) {
      killTree(appChild); appChild = null;
      throw new Error('ALERTA dev-app ocupou a porta 3000 protegida; arvore encerrada imediatamente');
    }
    try {
      const res = await fetch('http://127.0.0.1:' + appPort + '/api/health', { signal: AbortSignal.timeout(15000) });
      const body = await res.text();
      const cc = res.headers.get('cache-control') || '';
      last = 'status=' + res.status + ' cc=' + cc + ' body=' + body.slice(0, 300);
      console.log('HEALTH_TENTATIVA ' + last);
      if (res.status === 200) {
        const parsed = JSON.parse(body);
        const shapeOk = parsed.status === 'ok' && parsed.db === 'ok' && typeof parsed.time === 'string';
        result = { ok: shapeOk && cc.includes('no-store'), stage: 'done', status: res.status, body: parsed, cacheControl: cc, shapeOk };
        break;
      }
    } catch (e) {
      last = 'fetch falhou: ' + e.message;
    }
    await sleep(2000);
  }
  if (!result.ok && result.stage === 'poll-health') throw new Error('health nao respondeu 200 conforme o contrato no prazo; ultima: ' + last + '; saida dev-app: ' + sanitize(appOut));

  // Fase degraded: encerra somente o PGlite da copia (processo nosso) e observa o 503 do contrato A.
  result.stage = 'poll-degraded';
  killTree(dbChild);
  dbChild = null;
  if (!(await waitFree(dbPort, 15000))) throw new Error('PGlite da copia nao liberou a porta ' + dbPort + ' na fase degraded');
  console.log('DEGRADED fase: PGlite da copia encerrado; sondando 503');
  const degradedDeadline = Date.now() + 90_000;
  let degradedLast = '';
  let degraded = null;
  while (Date.now() < degradedDeadline) {
    if (appChild.exitCode !== null) throw new Error('dev-app encerrou na fase degraded (codigo ' + appChild.exitCode + '): ' + sanitize(appOut));
    if (!port3000AtStart && (await tcp(3000))) {
      killTree(appChild); appChild = null;
      throw new Error('ALERTA dev-app ocupou a porta 3000 protegida na fase degraded; arvore encerrada imediatamente');
    }
    try {
      const res = await fetch('http://127.0.0.1:' + appPort + '/api/health', { signal: AbortSignal.timeout(15000) });
      const body = await res.text();
      const cc = res.headers.get('cache-control') || '';
      degradedLast = 'status=' + res.status + ' cc=' + cc + ' body=' + body.slice(0, 300);
      console.log('HEALTH_DEGRADED_TENTATIVA ' + degradedLast);
      if (res.status === 503) {
        const parsed = JSON.parse(body);
        const shapeOk = parsed.status === 'degraded' && parsed.db === 'down' && typeof parsed.time === 'string';
        degraded = { status: res.status, body: parsed, cacheControl: cc, shapeOk: shapeOk && cc.includes('no-store') };
        break;
      }
    } catch (e) {
      degradedLast = 'fetch falhou: ' + e.message;
    }
    await sleep(2000);
  }
  if (!degraded?.shapeOk) throw new Error('503 degraded do contrato A nao observado no prazo; ultima: ' + degradedLast + '; saida dev-app: ' + sanitize(appOut));
  result = { ...result, ok: result.ok && degraded.shapeOk, stage: 'done', degraded };
  console.log('HEALTH_RESULTADO ' + JSON.stringify(result));
} catch (e) {
  result = { ok: false, stage: result.stage, error: sanitize(e.message || e) };
  console.error('HEALTH_FALHA ' + JSON.stringify(result));
} finally {
  if (appChild) killTree(appChild);
  if (dbChild) killTree(dbChild);
  await sleep(1500);
  const freeApp = await waitFree(appPort, 15000);
  const freeDb = await waitFree(dbPort, 15000);
  console.log('LIMPEZA portas: app_livre=' + freeApp + ' db_livre=' + freeDb);
  if (!basename(copyDir).startsWith('.local-db-healthtest-')) console.error('RECUSA apagar diretorio inesperado');
  else if (keep) console.log('LIMPEZA --keep: copia mantida em ' + copyDir);
  else {
    try { await rm(copyDir, { recursive: true, force: true }); console.log('LIMPEZA copia removida existe=' + existsSync(copyDir)); }
    catch (e) { console.error('LIMPEZA FALHOU: ' + sanitize(e.message)); result.ok = false; }
  }
  console.log('RESULT_JSON ' + JSON.stringify({ ok: result.ok, stage: result.stage, status: result.status ?? null, shapeOk: result.shapeOk ?? null, degradedStatus: result.degraded?.status ?? null, degradedShapeOk: result.degraded?.shapeOk ?? null, cacheControl: result.cacheControl ?? null, appPort, dbPort }));
  process.exitCode = result.ok ? 0 : 1;
}