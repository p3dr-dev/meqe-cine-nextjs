// Reconciliacao automatizada P0-3 (GT-DA-01): API/SQL do Backend x consultas canonicas (METRICS.md §11).
// Uso SQL (copia do banco, nunca o .local-db vivo):
//   robocopy .local-db <copia> /E   &&   node company/data/reconcile-p03.mjs --db-copy <copia> --dia 2026-12-12 --dias 13
// Uso API (servidor em 3100+; Bearer ou cookie so via env):  MEQE_ADMIN_TOKEN=<token> node company/data/reconcile-p03.mjs --db-copy <copia-sql> --api-base http://127.0.0.1:3100 --ui-check
// Aceite: divergencia zero em todas as celulas (serie, agregado e resumo) + Q-CANON-4 zero. Exit 0 = aceite, 1 = divergencia/erro, 2 = uso.
import { readFileSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
function argVal(name) { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; }
function fail(msg, code) { console.error('RECON_ERROR ' + msg); process.exit(code); }
if (args.includes('--help') || args.includes('-h')) {
  console.log('Opcoes: --db-copy <dir-copia-pglite> (obrigatorio, exceto modo --ui-check sozinho) | --dia AAAA-MM-DD | --dias N | --api-base http://127.0.0.1:3100 | --ui-check (rotulos AdminDashboard CA-4)');
  console.log('Padrao sem --dia: janela do menor dia (paid_at/checked_in_at, SP) ate hoje SP, teto de 31 dias. Porta 3000 recusada (protegida).');
  process.exit(0);
}
const dbCopy = argVal('--db-copy');
function uiLabelDiffs() {
  const lines = readFileSync(resolve(root, 'components/AdminDashboard.tsx'), 'utf8').split(/\r?\n/);
  const pairs = [['paidOrders', 'pedidos pagos'], ['paidTickets', 'ingressos pagos'], ['checkedInOrders', 'pedidos retirados'], ['checkedInTickets', 'ingressos retirados']];
  const out = [];
  for (const [v, label] of pairs) { if (!lines.some((l) => l.includes(v) && l.toLowerCase().includes(label))) out.push('UI_LABEL ausente: ' + label + ' <- ' + v); }
  lines.forEach((l, i) => { const low = l.toLowerCase(); if ((low.includes('ingressos pagos') || low.includes('ingressos retirados')) && (l.includes('paidOrders') || l.includes('checkedInOrders'))) out.push('UI_LABEL errado linha ' + (i + 1) + ': ' + l.trim().slice(0, 160)); });
  if (!lines.some((l) => l.includes('kpiSummary') && l.includes('checkedInOrders'))) console.log('UI_AVISO resumo (kpiSummary) ainda sem checkedInOrders/checkedInTickets - cards de retirados no Resumo ausentes (API B3 ja entrega)');
  return out;
}
if (args.includes('--ui-check') && !argVal('--db-copy')) { const d = uiLabelDiffs(); d.forEach((x) => console.log('DIVERGENCIA ' + x)); console.log('UI_LABELS ' + (d.length ? 'FAIL divergencias=' + d.length : 'OK 4/4 rotulos corretos')); process.exit(d.length ? 1 : 0); }
if (!dbCopy) fail('--db-copy obrigatorio (copia do .local-db; ver METRICS.md §11.9).', 2);
const dbDir = resolve(dbCopy);
if (basename(dbDir) === '.local-db') fail('recusado: --db-copy aponta para o banco vivo (.local-db). Copie antes: robocopy .local-db <copia> /E', 2);
const apiBase = argVal('--api-base');
let apiCookie = ''; let apiAuth = {}; 
if (apiBase) {
  let u; try { u = new URL(apiBase); } catch { fail('--api-base invalida: ' + apiBase, 2); }
  if (u.port === '3000') fail('recusado: porta 3000 protegida. Use 3100+ (servidor proprio).', 2);
  const token = process.env.MEQE_ADMIN_TOKEN || '';
  apiCookie = process.env.MEQE_ADMIN_COOKIE || '';
  if (!token && !apiCookie) fail('MEQE_ADMIN_TOKEN (Bearer) ou MEQE_ADMIN_COOKIE nao definida; nunca em arquivo/log.', 2);
  apiAuth = token ? { Authorization: 'Bearer ' + token } : { Cookie: apiCookie };
}
const { PGlite } = await import(pathToFileURL(resolve(root, 'node_modules/@electric-sql/pglite/dist/index.js')).href);
const db = await PGlite.create(dbDir);

// Janela SP padrao: menor dia com paid_at/checked_in_at ate hoje (SP), teto 31 dias.
async function defaultWindow() {
  const r = (await db.query("SELECT to_char(LEAST(COALESCE((SELECT MIN(paid_at) FROM cinema_orders), NOW()), COALESCE((SELECT MIN(checked_in_at) FROM cinema_orders), NOW())) AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS d")).rows[0];
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).slice(0, 10);
  const diff = Math.round((Date.parse(today + 'T12:00:00Z') - Date.parse(r.d + 'T12:00:00Z')) / 86400000) + 1;
  if (diff <= 31) return { dia: r.d, dias: diff };
  const start = new Date(Date.parse(today + 'T12:00:00Z') - 30 * 86400000).toISOString().slice(0, 10);
  return { dia: start, dias: 31 };
}
let dia = argVal('--dia'); let dias = Number(argVal('--dias') || '0');
if (!dia || !dias) { const w = await defaultWindow(); dia = dia || w.dia; dias = dias || w.dias; }
if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !Number.isInteger(dias) || dias < 1 || dias > 31) fail('janela invalida: --dia AAAA-MM-DD --dias 1..31', 2);
const startIso = dia + 'T00:00:00-03:00';

// Canonica Q-CANON-1 (METRICS.md §11.3) e SQL do Backend em getReportSeries (verbatim, 2026-12-24):
// se o Backend mudar o SQL, atualizar BACKEND_SERIES junto - divergencia encontrada e o alarme desejado.
const CANON_SERIES = "SELECT to_char(d.dia AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD') AS data, (SELECT COUNT(*) FROM cinema_orders o WHERE o.status='paid' AND o.paid_at>=d.dia AND o.paid_at<d.dia+INTERVAL '1 day') AS pedidos_pagos, (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id=o.id WHERE o.status='paid' AND o.paid_at>=d.dia AND o.paid_at<d.dia+INTERVAL '1 day') AS ingressos_pagos, (SELECT COUNT(*) FROM cinema_orders o WHERE o.checked_in_at>=d.dia AND o.checked_in_at<d.dia+INTERVAL '1 day') AS pedidos_retirados, (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id=o.id WHERE o.checked_in_at>=d.dia AND o.checked_in_at<d.dia+INTERVAL '1 day') AS ingressos_retirados, (SELECT COALESCE(SUM(o.total_cents),0) FROM cinema_orders o WHERE o.status='paid' AND o.paid_at>=d.dia AND o.paid_at<d.dia+INTERVAL '1 day') AS receita_centavos FROM generate_series($1::timestamptz, $1::timestamptz + make_interval(days => $2::int) - INTERVAL '1 day', INTERVAL '1 day') AS d(dia) ORDER BY d.dia";
const BACKEND_SERIES = "SELECT to_char(dias.dia AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD') AS dia, (SELECT COUNT(*) FROM cinema_orders AS orders WHERE orders.status='paid' AND orders.paid_at>=dias.dia AND orders.paid_at<dias.dia+INTERVAL '1 day') AS paid_count, (SELECT COUNT(*) FROM cinema_orders AS orders JOIN cinema_order_items AS item ON item.order_id=orders.id WHERE orders.status='paid' AND orders.paid_at>=dias.dia AND orders.paid_at<dias.dia+INTERVAL '1 day') AS paid_tickets_count, (SELECT COALESCE(SUM(orders.total_cents),0) FROM cinema_orders AS orders WHERE orders.status='paid' AND orders.paid_at>=dias.dia AND orders.paid_at<dias.dia+INTERVAL '1 day') AS revenue_cents, (SELECT COUNT(*) FROM cinema_orders AS orders WHERE orders.checked_in_at>=dias.dia AND orders.checked_in_at<dias.dia+INTERVAL '1 day') AS checked_orders_count, (SELECT COUNT(*) FROM cinema_orders AS orders JOIN cinema_order_items AS item ON item.order_id=orders.id WHERE orders.checked_in_at>=dias.dia AND orders.checked_in_at<dias.dia+INTERVAL '1 day') AS checked_tickets_count FROM generate_series($1::timestamptz, $1::timestamptz + make_interval(days => $2::int) - INTERVAL '1 day', INTERVAL '1 day') AS dias(dia) ORDER BY dias.dia";
const CANON_RESUMO = "WITH period AS (SELECT CASE $1 WHEN 'today' THEN date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo' WHEN 'week' THEN date_trunc('week', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo' ELSE NULL END AS start) SELECT (SELECT COUNT(*) FROM cinema_orders, period WHERE status='paid' AND (period.start IS NULL OR paid_at>=period.start)) AS pedidos_pagos, (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id=o.id, period WHERE o.status='paid' AND (period.start IS NULL OR o.paid_at>=period.start)) AS ingressos_pagos, (SELECT COALESCE(SUM(total_cents),0) FROM cinema_orders, period WHERE status='paid' AND (period.start IS NULL OR paid_at>=period.start)) AS receita_centavos, (SELECT COUNT(*) FROM cinema_orders, period WHERE checked_in_at IS NOT NULL AND (period.start IS NULL OR checked_in_at>=period.start)) AS pedidos_retirados, (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id=o.id, period WHERE o.checked_in_at IS NOT NULL AND (period.start IS NULL OR o.checked_in_at>=period.start)) AS ingressos_retirados";
const BACKEND_RESUMO = "WITH period AS (SELECT CASE $1 WHEN 'today' THEN date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo' WHEN 'week' THEN date_trunc('week', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo' ELSE NULL END AS start) SELECT (SELECT COUNT(*) FROM cinema_orders, period WHERE status='paid' AND (period.start IS NULL OR paid_at>=period.start)) AS paid_orders, (SELECT COUNT(*) FROM cinema_order_items AS item JOIN cinema_orders AS orders ON orders.id=item.order_id, period WHERE orders.status='paid' AND (period.start IS NULL OR orders.paid_at>=period.start)) AS paid_tickets, (SELECT COALESCE(SUM(total_cents),0) FROM cinema_orders, period WHERE status='paid' AND (period.start IS NULL OR paid_at>=period.start)) AS revenue_cents, (SELECT COUNT(*) FROM cinema_orders, period WHERE checked_in_at IS NOT NULL AND (period.start IS NULL OR checked_in_at>=period.start)) AS checked_in_orders, (SELECT COUNT(*) FROM cinema_order_items AS item JOIN cinema_orders AS orders ON orders.id=item.order_id, period WHERE orders.checked_in_at IS NOT NULL AND (period.start IS NULL OR orders.checked_in_at>=period.start)) AS checked_in_tickets";
const CANON_AGG = "SELECT (SELECT COUNT(*) FROM cinema_orders o WHERE o.status='paid' AND o.paid_at>=$1::timestamptz AND o.paid_at<$1::timestamptz+make_interval(days=>$2::int)) AS pedidos_pagos, (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id=o.id WHERE o.status='paid' AND o.paid_at>=$1::timestamptz AND o.paid_at<$1::timestamptz+make_interval(days=>$2::int)) AS ingressos_pagos, (SELECT COUNT(*) FROM cinema_orders o WHERE o.checked_in_at>=$1::timestamptz AND o.checked_in_at<$1::timestamptz+make_interval(days=>$2::int)) AS pedidos_retirados, (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id=o.id WHERE o.checked_in_at>=$1::timestamptz AND o.checked_in_at<$1::timestamptz+make_interval(days=>$2::int)) AS ingressos_retirados, (SELECT COALESCE(SUM(total_cents),0) FROM cinema_orders o WHERE o.status='paid' AND o.paid_at>=$1::timestamptz AND o.paid_at<$1::timestamptz+make_interval(days=>$2::int)) AS receita_centavos";
const CANON_INTEGRITY = "SELECT (SELECT COUNT(*) FROM cinema_orders o WHERE o.status='paid' AND NOT EXISTS (SELECT 1 FROM cinema_order_items i WHERE i.order_id=o.id)) AS pagos_sem_itens, (SELECT COUNT(*) FROM cinema_orders o JOIN (SELECT order_id, SUM(price_cents) s FROM cinema_order_items GROUP BY order_id) x ON x.order_id=o.id WHERE o.status='paid' AND o.total_cents<>x.s) AS pagos_total_diverge_itens, (SELECT COUNT(*) FROM cinema_orders WHERE checked_in_at IS NOT NULL AND status<>'paid') AS retirados_nao_pagos";

const diffs = [];
function cmp(label, a, b) { if (Number(a) !== Number(b)) diffs.push(label + ': api/backend=' + a + ' canonico=' + b + ' divergencia=' + (Number(a) - Number(b))); }
const P = [startIso, dias];
const canonRows = (await db.query(CANON_SERIES, P)).rows;
const backRows = (await db.query(BACKEND_SERIES, P)).rows;
if (canonRows.length !== backRows.length) diffs.push('serie linhas: backend=' + backRows.length + ' canonico=' + canonRows.length);
canonRows.forEach((c, i) => { const b = backRows[i] || {}; const d = c.data; cmp(d + '.pedidos_pagos', b.paid_count, c.pedidos_pagos); cmp(d + '.ingressos_pagos', b.paid_tickets_count, c.ingressos_pagos); cmp(d + '.pedidos_retirados', b.checked_orders_count, c.pedidos_retirados); cmp(d + '.ingressos_retirados', b.checked_tickets_count, c.ingressos_retirados); cmp(d + '.receita_centavos', b.revenue_cents, c.receita_centavos); });
const integ = (await db.query(CANON_INTEGRITY)).rows[0];
for (const k of Object.keys(integ)) if (Number(integ[k]) !== 0) diffs.push('Q-CANON-4.' + k + '=' + integ[k] + ' (exigido 0)');
const resumoCanon = {}, resumoBack = {};
for (const per of ['all', 'week', 'today']) {
  resumoCanon[per] = (await db.query(CANON_RESUMO, [per])).rows[0];
  resumoBack[per] = (await db.query(BACKEND_RESUMO, [per])).rows[0];
  cmp('resumo.' + per + '.pedidos_pagos', resumoBack[per].paid_orders, resumoCanon[per].pedidos_pagos);
  cmp('resumo.' + per + '.ingressos_pagos', resumoBack[per].paid_tickets, resumoCanon[per].ingressos_pagos);
  cmp('resumo.' + per + '.receita_centavos', resumoBack[per].revenue_cents, resumoCanon[per].receita_centavos);
  cmp('resumo.' + per + '.pedidos_retirados', resumoBack[per].checked_in_orders, resumoCanon[per].pedidos_retirados);
  cmp('resumo.' + per + '.ingressos_retirados', resumoBack[per].checked_in_tickets, resumoCanon[per].ingressos_retirados);
}
const agg = (await db.query(CANON_AGG, P)).rows[0];
let apiChecked = 'nao (modo SQL: Backend-SQL verbatim x canonico)';
if (apiBase) {
  apiChecked = 'sim';
  const headers = apiAuth;
  async function getText(path) { const r = await fetch(apiBase.replace(/\/$/, '') + path, { headers, signal: AbortSignal.timeout(10000) }); if (!r.ok) fail('API ' + path + ' HTTP ' + r.status, 1); return await r.text(); }
  // CSV diario: data;receita_centavos;pedidos_pagos;ingressos_pagos;pedidos_retirados;ingressos_retirados
  const csvText = (await getText('/api/admin/relatorio?dia=' + dia + '&dias=' + dias + '&format=csv')).replace(/^\uFEFF/, '');
  const csvLines = csvText.trim().split(/\r?\n/);
  const header = csvLines[0].split(';').join(',');
  if (header !== 'data,receita_centavos,pedidos_pagos,ingressos_pagos,pedidos_retirados,ingressos_retirados') diffs.push('CSV header inesperado: ' + csvLines[0]);
  const csvRows = csvLines.slice(1).filter(Boolean).map((l) => l.split(';'));
  if (csvRows.length !== canonRows.length) diffs.push('CSV linhas: api=' + csvRows.length + ' canonico=' + canonRows.length);
  canonRows.forEach((c, i) => { const r = csvRows[i] || []; if (r[0] !== c.data) diffs.push('CSV linha ' + i + ' data: api=' + r[0] + ' canonico=' + c.data); cmp(c.data + '.csv.receita', r[1], c.receita_centavos); cmp(c.data + '.csv.pedidos_pagos', r[2], c.pedidos_pagos); cmp(c.data + '.csv.ingressos_pagos', r[3], c.ingressos_pagos); cmp(c.data + '.csv.pedidos_retirados', r[4], c.pedidos_retirados); cmp(c.data + '.csv.ingressos_retirados', r[5], c.ingressos_retirados); });
  // JSON agregado do relatorio x Q-CANON-2
  const daily = JSON.parse(await getText('/api/admin/relatorio?dia=' + dia + '&dias=' + dias));
  cmp('agregado.receita', daily.revenueCents, agg.receita_centavos); cmp('agregado.pedidos_pagos', daily.paidOrders, agg.pedidos_pagos); cmp('agregado.ingressos_pagos', daily.paidTickets, agg.ingressos_pagos); cmp('agregado.pedidos_retirados', daily.checkedInOrders, agg.pedidos_retirados); cmp('agregado.ingressos_retirados', daily.checkedInTickets, agg.ingressos_retirados);
  // Resumo HTTP x Q-CANON-3
  for (const per of ['all', 'week', 'today']) { const s = JSON.parse(await getText('/api/admin/resumo?periodo=' + per)); cmp('resumoHTTP.' + per + '.pedidos_pagos', s.paidOrders, resumoCanon[per].pedidos_pagos); cmp('resumoHTTP.' + per + '.ingressos_pagos', s.paidTickets, resumoCanon[per].ingressos_pagos); cmp('resumoHTTP.' + per + '.receita', s.revenueCents, resumoCanon[per].receita_centavos); cmp('resumoHTTP.' + per + '.pedidos_retirados', s.checkedInOrders, resumoCanon[per].pedidos_retirados); cmp('resumoHTTP.' + per + '.ingressos_retirados', s.checkedInTickets, resumoCanon[per].ingressos_retirados); }
}
if (args.includes('--ui-check')) { const ud = uiLabelDiffs(); ud.forEach((d) => diffs.push(d)); if (!ud.length) console.log('UI_LABELS OK 4/4 rotulos corretos'); }
await db.close();
const aceite = diffs.length === 0;
console.log('RECON_RESULT janela=' + dia + '+' + dias + 'd SP serie_dias=' + canonRows.length + ' api_http=' + apiChecked);
console.log('RECON_TOTAIS pedidos_pagos=' + agg.pedidos_pagos + ' ingressos_pagos=' + agg.ingressos_pagos + ' pedidos_retirados=' + agg.pedidos_retirados + ' ingressos_retirados=' + agg.ingressos_retirados + ' receita_centavos=' + agg.receita_centavos);
console.log('RECON_INTEGRIDADE pagos_sem_itens=' + integ.pagos_sem_itens + ' pagos_total_diverge_itens=' + integ.pagos_total_diverge_itens + ' retirados_nao_pagos=' + integ.retirados_nao_pagos);
diffs.slice(0, 50).forEach((d) => console.log('DIVERGENCIA ' + d));
console.log('RECON_ACEITE ' + (aceite ? 'SIM divergencia=0' : 'NAO divergencias=' + diffs.length));
process.exit(aceite ? 0 : 1);
