#!/usr/bin/env node
// Teste de restore isolado (DevOps/SRE) - nunca toca no banco vivo.
// Uso:
//   node scripts/db-restore-test.mjs --from-local-db-copy [--keep]
//   node scripts/db-restore-test.mjs --live [--keep]
//   node scripts/db-restore-test.mjs --dump backups/<arquivo>.json [--keep]
// Opcoes: --src-port N (padrao 54329), --port N (padrao 54330), --keep (mantem diretorios de teste)
// Fluxo: backup novo -> servidor PGlite temporario vazio -> migrate -> restore -> contagens == dump.
// Os diretorios .local-db-restore-* sao descartaveis (apagados ao final, salvo --keep).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, readFile, rm } from 'node:fs/promises';
import { connect, createServer } from 'node:net';
import { basename, join, resolve } from 'node:path';
import { verifyDumpChecksum } from './db-dump-integrity.mjs';

const root = resolve(import.meta.dirname, '..');
const isWin = process.platform === 'win32';
const argv = process.argv.slice(2);
const has = (flag) => argv.includes(flag);
const valueOf = (flag, fallback) => {
  const index = argv.indexOf(flag);
  return index >= 0 && argv[index + 1] ? argv[index + 1] : fallback;
};
const keep = has('--keep');
const srcPort = Number(valueOf('--src-port', '54329'));
const testPort = Number(valueOf('--port', '54330'));
const dumpArg = valueOf('--dump', '');
const live = has('--live');
const fromCopy = has('--from-local-db-copy');
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const srcDir = join(root, '.local-db-restore-src-' + stamp);
const testDir = join(root, '.local-db-restore-test-' + stamp);
const running = [];

function fail(message) {
  throw new Error(message);
}

function checkPort(port, flag) {
  if (!Number.isInteger(port) || port < 3100 || port > 65535 || port === 3000 || port === 54328) {
    fail(flag + ' invalido: ' + port + ' (use porta de teste >= 3100, nunca 3000/54328).');
  }
}
checkPort(srcPort, '--src-port');
checkPort(testPort, '--port');
if (srcPort === testPort) fail('--src-port e --port nao podem ser iguais.');
const modes = [live, fromCopy, Boolean(dumpArg)].filter(Boolean).length;
if (modes !== 1) fail('Informe exatamente um modo: --from-local-db-copy, --live ou --dump <arquivo>.');

const sanitize = (text) => String(text).replace(/postgresql:\/\/[^@\s'"]+@/gi, 'postgresql://***@').slice(-4000);
const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms));

function tcpConnect(port) {
  return new Promise((done) => {
    const socket = connect({ host: '127.0.0.1', port });
    const finish = (ok) => { socket.destroy(); done(ok); };
    socket.setTimeout(1500, () => finish(false));
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });
}

function portFree(port) {
  return new Promise((done) => {
    const server = createServer();
    server.once('error', () => done(false));
    server.listen(port, '127.0.0.1', () => server.close(() => done(true)));
  });
}

async function waitPortFree(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await portFree(port)) return true;
    await sleep(500);
  }
  return portFree(port);
}

async function runNodeScript(relativePath, env, label, timeoutMs = 600_000, scriptArgs = []) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(process.execPath, [join(root, relativePath), ...scriptArgs], {
      cwd: root,
      env: { ...process.env, ...env },
      windowsHide: true,
    });
    let output = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      rejectRun(new Error(label + ': tempo limite excedido. Saida: ' + sanitize(output)));
    }, timeoutMs);
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.once('error', (error) => { clearTimeout(timer); rejectRun(error); });
    child.once('exit', (code) => {
      clearTimeout(timer);
      if (code === 0) resolveRun(output);
      else rejectRun(new Error(label + ' encerrou com codigo ' + code + '. Saida: ' + sanitize(output)));
    });
  });
}

function killChild(child) {
  if (!child || child.exitCode !== null || child.killed) return;
  if (isWin && child.pid) {
    const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true });
    killer.on('error', () => {});
  } else {
    try { child.kill('SIGTERM'); } catch { /* ja encerrado */ }
  }
}

async function startServer(dbDir, port, label) {
  const bin = join(root, 'node_modules', '.bin', isWin ? 'pglite-server.cmd' : 'pglite-server');
  if (!existsSync(bin)) fail('pglite-server nao encontrado em ' + bin);
  const serverArgs = ['--db=' + dbDir, '--port=' + String(port), '--max-connections', '5', '--include-database-url'];
  const child = isWin
    ? spawn(bin, serverArgs, { cwd: root, shell: true, windowsHide: true })
    : spawn(bin, serverArgs, { cwd: root, windowsHide: true });
  running.push({ child, port, label });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) fail(label + ' encerrou cedo (codigo ' + child.exitCode + '). Saida: ' + sanitize(output));
    if (await tcpConnect(port)) break;
    await sleep(500);
  }
  if (!(await tcpConnect(port))) fail(label + ' nao abriu a porta ' + port + ' em 90 s. Saida: ' + sanitize(output));
  const match = output.match(/postgresql:\/\/[^\s'"]+/i);
  const url = match ? match[0].replace(/[.,;]+$/, '') : 'postgresql://postgres:postgres@127.0.0.1:' + port + '/postgres';
  let parsed;
  try { parsed = new URL(url); } catch { fail(label + ': DATABASE_URL capturada invalida.'); }
  if (Number(parsed.port) !== port) fail(label + ': URL capturada aponta para a porta ' + parsed.port + ', nao ' + port + ' (recusando prosseguir).');
  console.log(label + ': servidor de teste na porta ' + port + ' (pid ' + child.pid + ')');
  return { child, url };
}

async function stopServer(entry, label) {
  const port = entry.port ?? running.find((candidate) => candidate.child === entry.child)?.port;
  killChild(entry.child);
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline && entry.child.exitCode === null) await sleep(250);
  const free = port ? await waitPortFree(port, 15_000) : false;
  console.log(label + ': servidor encerrado; porta ' + port + (free ? ' livre' : ' AINDA OCUPADA'));
  return free;
}

async function removeIsolatedDir(dir) {
  if (!basename(dir).startsWith('.local-db-restore-')) fail('Recusando apagar diretorio fora do padrao de teste: ' + dir);
  if (!resolve(dir).startsWith(root)) fail('Recusando apagar diretorio fora do projeto: ' + dir);
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      await rm(dir, { recursive: true, force: true });
      return;
    } catch {
      if (attempt === 5) throw new Error('Nao consegui apagar ' + dir + ' apos encerrar o servidor.');
      await sleep(1000);
    }
  }
}

function expectedCounts(dump) {
  const counts = {};
  for (const [name, table] of Object.entries(dump.tabelas)) counts[name] = table.linhas.length;
  return counts;
}

function compareCounts(expected, actual) {
  // So as tabelas DO DUMP sao conferidas. Tabelas extras no destino (schema mais novo
  // que o dump ou escrita externa na porta de teste) sao avisadas, nunca divergencia
  // do restore - incidente real em 24/12: growth_* recebeu linhas de outro processo.
  const names = Object.keys(expected).sort();
  const mismatches = [];
  for (const name of names) {
    const exp = expected[name] ?? 0;
    const act = actual[name] ?? 0;
    console.log('  ' + name.padEnd(30) + ' esperado=' + exp + ' restaurado=' + act + (exp === act ? ' OK' : ' DIVERGE'));
    if (exp !== act) mismatches.push(name + ' esperado=' + exp + ' restaurado=' + act);
  }
  const extras = Object.keys(actual).filter((name) => !(name in expected)).sort();
  for (const name of extras) console.log('  ' + name.padEnd(30) + ' fora do dump (ignorado): restaurado=' + actual[name]);
  return mismatches;
}

async function validateDump(file) {
  const raw = await readFile(file, 'utf8');
  let dump;
  try { dump = JSON.parse(raw); } catch { fail('Dump nao e JSON valido: ' + file); }
  if (dump.formato !== 1 || !dump.tabelas || typeof dump.tabelas !== 'object') fail('Dump invalido (formato != 1 ou sem tabelas): ' + file);
  const counts = expectedCounts(dump);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (!Object.keys(counts).length || total === 0) fail('Dump vazio (sem linhas): ' + file);
  const checksum = verifyDumpChecksum(dump);
  if (checksum.present && !checksum.ok) fail('Checksum interno diverge do conteudo (' + checksum.reason + '): ' + file);
  if (!checksum.present && !(process.env.MEQE_ALLOW_LEGACY_DUMP === '1' && process.env.MEQE_REQUIRE_CHECKSUM !== '1')) fail('Dump sem checksum interno recusado (obrigatorio no restore; legado exige MEQE_ALLOW_LEGACY_DUMP=1 sem MEQE_REQUIRE_CHECKSUM=1): ' + file);
  console.log('Dump valido: ' + basename(file) + ' criadoEm=' + dump.criadoEm + ' tabelas=' + Object.keys(counts).length + ' linhas=' + total + ' checksum=' + (checksum.present ? 'OK' : 'ausente-legado-autorizado'));
  return { dump, counts, total };
}

function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) fail('Saida sem JSON: ' + sanitize(text));
  return JSON.parse(text.slice(start, end + 1));
}

let dumpPath = dumpArg ? resolve(root, dumpArg) : '';
let srcEntry = null;
let testEntry = null;
let ok = false;

try {
  for (const port of [srcPort, testPort]) {
    if (!(await portFree(port))) fail('Porta de teste ' + port + ' ja esta ocupada; abortando sem tocar em nada.');
  }

  if (fromCopy) {
    const liveDir = join(root, '.local-db');
    if (!existsSync(liveDir)) fail('Diretorio .local-db nao encontrado.');
    console.log('Modo: backup a partir de COPIA isolada de .local-db (o original nao e aberto).');
    await cp(liveDir, srcDir, { recursive: true });
    const started = await startServer(srcDir, srcPort, 'Origem (copia)');
    srcEntry = started;
    const out = await runNodeScript('scripts/db-backup.mjs', { DATABASE_URL: started.url }, 'db-backup (copia)');
    const saved = out.match(/Backup salvo em (.+)/);
    if (!saved) fail('Nao consegui localizar o arquivo gerado pelo db-backup. Saida: ' + sanitize(out));
    dumpPath = saved[1].trim();
    console.log('Backup fresco: ' + basename(dumpPath));
    if (!(await stopServer(srcEntry, 'Origem (copia)'))) fail('Porta da copia nao liberou; abortando antes do restore.');
    srcEntry = null;
  } else if (live) {
    if (!process.env.DATABASE_URL) fail('--live exige DATABASE_URL do banco vivo apenas para o backup.');
    console.log('Modo: backup a partir do banco vivo via DATABASE_URL (somente leitura, snapshot consistente).');
    const out = await runNodeScript('scripts/db-backup.mjs', { DATABASE_URL: process.env.DATABASE_URL }, 'db-backup (vivo)');
    const saved = out.match(/Backup salvo em (.+)/);
    if (!saved) fail('Nao consegui localizar o arquivo gerado pelo db-backup. Saida: ' + sanitize(out));
    dumpPath = saved[1].trim();
    console.log('Backup fresco: ' + basename(dumpPath));
  } else {
    console.log('Modo: restore do dump informado ' + basename(dumpPath));
  }

  const { counts: expected, total } = await validateDump(dumpPath);

  const startedTest = await startServer(testDir, testPort, 'Destino (isolado)');
  testEntry = startedTest;
  const envTest = { DATABASE_URL: startedTest.url, MIGRATION_DATABASE_URL: startedTest.url };
  await runNodeScript('scripts/migrate.mjs', envTest, 'db:migrate (isolado)');
  console.log('Migracoes aplicadas no banco isolado.');
  await runNodeScript('scripts/db-restore.mjs', envTest, 'db:restore (isolado)', 600_000, [dumpPath]);

  const countsOut = await runNodeScript('scripts/db-counts.mjs', envTest, 'db-counts (isolado)');
  const actual = extractJson(countsOut).counts;
  if (!(await stopServer(testEntry, 'Destino (isolado)'))) fail('Porta do banco isolado nao liberou.');
  testEntry = null;

  console.log('Comparacao dump x banco restaurado:');
  const mismatches = compareCounts(expected, actual);
  if (mismatches.length) fail('Divergencias: ' + mismatches.join('; '));
  ok = true;
  console.log('RESULTADO: PASS restore isolado confere com o dump (' + Object.keys(expected).length + ' tabelas, ' + total + ' linhas) em ' + basename(dumpPath));
} catch (error) {
  console.error('RESULTADO: FAIL ' + sanitize(error.message || error));
  process.exitCode = 1;
} finally {
  for (const entry of running) {
    if (entry.child.exitCode === null) {
      killChild(entry.child);
      await waitPortFree(entry.port, 10_000).catch(() => {});
    }
  }
  if (!keep) {
    for (const dir of [srcDir, testDir]) {
      if (existsSync(dir)) {
        try { await removeIsolatedDir(dir); console.log('Limpeza: removido ' + basename(dir)); }
        catch (cleanupError) { console.error('Limpeza FALHOU em ' + basename(dir) + ': ' + sanitize(cleanupError.message)); process.exitCode = 1; }
      }
    }
  } else {
    console.log('Limpeza: --keep informado; diretorios de teste mantidos.');
  }
  console.log('Fim do teste de restore isolado: ' + (ok ? 'PASS' : 'FAIL'));
}