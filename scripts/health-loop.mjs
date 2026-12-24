#!/usr/bin/env node
// Loop de saude por ciclo (DevOps/SRE): ops-status --json + health efemero na 3101.
// Uso: node scripts/health-loop.mjs
// 1) ops-status --json (somente leitura): FAILs de :3000/:54328 sao do processo EXTERNO
//    protegido - sao registrados como externalDown, nunca "corrigidos" tocando a porta.
// 2) health-check-ephemeral.mjs: contrato A (200 ok + 503 degraded) em copia isolada,
//    com auto-limpeza. Exit 0 <=> health efemero PASS; estado externo nao reprova o loop.
// Sem tarefa agendada: repetir manualmente a cada ciclo ate ordem escrita do CEO.
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const sanitize = (t) => String(t)
  .replace(/postgresql:\/\/[^@\s'"]+@/gi, 'postgresql://***@')
  .replace(/(TOKEN|SECRET)[^\n]*/gi, '$1=***')
  .slice(-2000);

function runNode(relativePath, args = [], timeoutMs = 300_000) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(process.execPath, [join(root, relativePath), ...args], { cwd: root, windowsHide: true });
    let output = '';
    const timer = setTimeout(() => { child.kill('SIGKILL'); rejectRun(new Error(relativePath + ' timeout')); }, timeoutMs);
    child.stdout.on('data', (c) => { output += c; });
    child.stderr.on('data', (c) => { output += c; });
    child.once('error', (e) => { clearTimeout(timer); rejectRun(e); });
    child.once('exit', (code) => { clearTimeout(timer); resolveRun({ code: code ?? -1, output }); });
  });
}

const opsRun = await runNode('scripts/ops-status.mjs', ['--json'], 60_000);
let ops = null;
try {
  const start = opsRun.output.indexOf('{');
  ops = JSON.parse(opsRun.output.slice(start));
} catch { ops = null; }
const opsSummary = ops
  ? { failures: ops.failures, checks: ops.checks.length, failed: ops.checks.filter((c) => c.level === 'FAIL').map((c) => c.name), warned: ops.checks.filter((c) => c.level === 'WARN').map((c) => c.name) }
  : { failures: null, checks: null, failed: [], warned: [], parseError: sanitize(opsRun.output) };
console.log('OPS_JSON failures=' + opsSummary.failures + ' checks=' + opsSummary.checks + ' failed=[' + opsSummary.failed.join('; ') + '] warned=[' + opsSummary.warned.join('; ') + ']');

const healthRun = await runNode('scripts/health-check-ephemeral.mjs', [], 300_000);
let health = null;
for (const line of healthRun.output.split('\n')) {
  if (line.startsWith('RESULT_JSON ')) { try { health = JSON.parse(line.slice('RESULT_JSON '.length)); } catch { health = null; } }
}
const ok = healthRun.code === 0 && health?.ok === true;
console.log('HEALTH_EFEMERO exit=' + healthRun.code + ' ' + JSON.stringify(health));
console.log('RESULT_JSON ' + JSON.stringify({ ok, stage: 'health-loop', opsFailures: opsSummary.failures, opsChecks: opsSummary.checks, externalDown: (opsSummary.failures ?? 0) > 0, healthStatus: health?.status ?? null, degradedStatus: health?.degradedStatus ?? null }));
if (!ok) console.error('Loop de saude: health efemero nao passou. Saida (saneada): ' + sanitize(healthRun.output));
process.exitCode = ok ? 0 : 1;