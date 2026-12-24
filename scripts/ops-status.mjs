#!/usr/bin/env node
// Status operacional somente leitura: portas, HTTP, backups, build e disco.
// Não escreve, não inicia e não para nada. Uso: node scripts/ops-status.mjs
import { existsSync, readdirSync, statSync } from 'node:fs';
import { statfs } from 'node:fs/promises';
import { request } from 'node:http';
import { connect } from 'node:net';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const lines = [];
const checks = [];
const jsonMode = process.argv.includes('--json');
let failures = 0;
const report = (level, name, detail) => {
  if (level === 'FAIL') failures += 1;
  lines.push(level.padEnd(4) + ' ' + name.padEnd(26) + ' ' + detail);
  checks.push({ level, name, detail });
};
const startedAt = new Date().toISOString();

const tcpCheck = (port) =>
  new Promise((done) => {
    const socket = connect({ host: '127.0.0.1', port });
    const finish = (ok) => {
      socket.destroy();
      done(ok);
    };
    socket.setTimeout(3000, () => finish(false));
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });

const httpCheck = (url) =>
  new Promise((done) => {
    const started = Date.now();
    let body = '';
    const req = request(url, { method: 'GET', timeout: 5000 }, (res) => {
      res.on('data', (chunk) => { if (body.length < 4096) body += chunk; });
      res.once('end', () => done({ status: res.statusCode ?? 0, ms: Date.now() - started, body }));
    });
    req.once('timeout', () => {
      req.destroy();
      done({ status: 0, ms: Date.now() - started, body });
    });
    req.once('error', () => done({ status: 0, ms: Date.now() - started, body }));
    req.end();
  });

if (!jsonMode) {
  console.log('Meqe Cine - status operacional (' + startedAt + ')');
  console.log('');
}

const dbUp = await tcpCheck(54328);
report(dbUp ? 'OK' : 'FAIL', 'banco PGlite :54328', dbUp ? 'escutando' : 'fora do ar (npm run dev)');

const appUp = await tcpCheck(3000);
report(appUp ? 'OK' : 'FAIL', 'app Next :3000', appUp ? 'escutando' : 'fora do ar');

const http = await httpCheck('http://127.0.0.1:3000/');
if (http.status === 200) report('OK', 'HTTP GET /', '200 em ' + http.ms + ' ms');
else if (http.status === 0) report('FAIL', 'HTTP GET /', 'sem resposta em ' + http.ms + ' ms');
else report('FAIL', 'HTTP GET /', 'status ' + http.status + ' em ' + http.ms + ' ms');

// Contrato A (company/architecture/CONTRACTS.md): GET /api/health do Backend.
// 200 {status:'ok',db:'ok',time} | 503 {status:'degraded',db:'down',time} | 404 rota ainda nao entregue.
if (!appUp) {
  report('WARN', 'GET /api/health', 'app fora do ar - contrato A nao verificado');
} else {
  const health = await httpCheck('http://127.0.0.1:3000/api/health');
  let parsed = null;
  try { parsed = JSON.parse(health.body); } catch { parsed = null; }
  if (health.status === 200 && parsed?.status === 'ok' && parsed?.db === 'ok' && typeof parsed?.time === 'string') {
    report('OK', 'GET /api/health', '200 {status ok, db ok} em ' + health.ms + ' ms');
  } else if (health.status === 200) {
    report('WARN', 'GET /api/health', '200 com shape fora do contrato A em ' + health.ms + ' ms');
  } else if (health.status === 503 && parsed?.db === 'down') {
    report('FAIL', 'GET /api/health', '503 db down (banco indisponivel) em ' + health.ms + ' ms');
  } else if (health.status === 404) {
    report('WARN', 'GET /api/health', 'rota ausente (contrato A pendente do Backend)');
  } else if (health.status === 0) {
    report('FAIL', 'GET /api/health', 'sem resposta em ' + health.ms + ' ms');
  } else {
    report('FAIL', 'GET /api/health', 'status ' + health.status + ' em ' + health.ms + ' ms');
  }
}

const backupDir = join(root, 'backups');
const backups = existsSync(backupDir)
  ? readdirSync(backupDir)
      .filter((name) => name.endsWith('.json'))
      .map((name) => ({ name, mtimeMs: statSync(join(backupDir, name)).mtimeMs }))
      .sort((a, b) => b.mtimeMs - a.mtimeMs)
  : [];
if (!backups.length) {
  report('FAIL', 'backups', 'nenhum dump em backups/');
} else {
  const ageHours = (Date.now() - backups[0].mtimeMs) / 3_600_000;
  const level = ageHours <= 24 ? 'OK' : ageHours <= 72 ? 'WARN' : 'FAIL';
  report(level, 'backups', backups.length + ' dumps; mais novo há ' + ageHours.toFixed(1) + ' h (' + backups[0].name + ')');
}

const buildId = join(root, '.next-pglite', 'BUILD_ID');
if (existsSync(buildId)) {
  const ageDays = (Date.now() - statSync(buildId).mtimeMs) / 86_400_000;
  report(ageDays <= 7 ? 'OK' : 'WARN', 'build produção local', '.next-pglite de ' + ageDays.toFixed(1) + ' dia(s) atrás');
} else {
  report('WARN', 'build produção local', 'sem .next-pglite (rode npm run build:local)');
}

const disk = await statfs(root);
const freeGb = (Number(disk.bfree) * Number(disk.bsize)) / 1024 ** 3;
report(freeGb < 1 ? 'FAIL' : freeGb < 5 ? 'WARN' : 'OK', 'disco livre', freeGb.toFixed(1) + ' GB');

if (jsonMode) {
  console.log(JSON.stringify({ generatedAt: startedAt, failures, checks }, null, 2));
} else {
  console.log(lines.join('\n'));
  console.log('');
  console.log(failures ? failures + ' verificação(ões) em FAIL.' : 'Tudo OK.');
}
process.exitCode = failures ? 1 : 0;