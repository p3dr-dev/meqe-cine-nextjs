// Reconciliacao do funil P0-1 (GT-DA-01/02, RF-6): reservation_created x cinema_orders por created_at (SP).
// Definicao completa: company/data/FUNNEL-RECONCILIATION.md. Aceite: |diffPct| <= 5% (exit 0); >5% alerta RF-6 (exit 1).
// Sem cinema_growth_events (GT-BE-01 pendente): imprime pedidos da janela e sai 2 (aguardando, nao e defeito do produto).
// Uso: robocopy .local-db <copia> /E && node company/data/reconcile-funnel.mjs --db-copy <copia> [--dia AAAA-MM-DD --dias N]
import { dirname, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
function argVal(n) { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; }
function fail(m, c) { console.error('FUNNEL_ERROR ' + m); process.exit(c); }
if (args.includes('--help')) { console.log('Opcoes: --db-copy <dir-copia> obrigatorio | --dia AAAA-MM-DD | --dias N (padrao: ultimos 7 dias SP ate hoje)'); process.exit(0); }
const dbCopy = argVal('--db-copy');
if (!dbCopy) fail('--db-copy obrigatorio (copia do .local-db).', 2);
const dbDir = resolve(dbCopy);
if (basename(dbDir) === '.local-db') fail('recusado: banco vivo (.local-db). Copie antes.', 2);
const { PGlite } = await import(pathToFileURL(resolve(root, 'node_modules/@electric-sql/pglite/dist/index.js')).href);
const db = await PGlite.create(dbDir);
let dia = argVal('--dia'); let dias = Number(argVal('--dias') || '0');
if (!dia || !dias) { const t = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).slice(0, 10); dia = new Date(Date.parse(t + 'T12:00:00Z') - 6 * 86400000).toISOString().slice(0, 10); dias = 7; }
if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !Number.isInteger(dias) || dias < 1 || dias > 366) fail('janela invalida', 2);
const startIso = dia + 'T00:00:00-03:00';
const hasTable = (await db.query("SELECT to_regclass('public.cinema_growth_events') AS t")).rows[0].t;
const ordersTot = (await db.query('SELECT COUNT(*) AS n FROM cinema_orders WHERE created_at >= $1::timestamptz AND created_at < $1::timestamptz + make_interval(days => $2::int)', [startIso, dias])).rows[0].n;
if (!hasTable) {
  console.log('FUNNEL_AGUARDANDO_GT_BE_01 cinema_growth_events ausente (POST /api/eventos pendente)');
  console.log('FUNNEL_ORDERS_ONLY janela=' + dia + '+' + dias + 'd SP pedidos_criados=' + ordersTot);
  await db.close(); process.exit(2);
}
const rows = (await db.query("SELECT to_char(d.dia AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD') AS data, (SELECT COUNT(*) FROM cinema_growth_events e WHERE e.name='reservation_created' AND e.created_at>=d.dia AND e.created_at<d.dia+INTERVAL '1 day') AS eventos, (SELECT COUNT(*) FROM cinema_orders o WHERE o.created_at>=d.dia AND o.created_at<d.dia+INTERVAL '1 day') AS pedidos FROM generate_series($1::timestamptz, $1::timestamptz + make_interval(days=>$2::int) - INTERVAL '1 day', INTERVAL '1 day') AS d(dia) ORDER BY d.dia", [startIso, dias])).rows;
let ev = 0, ord = 0;
rows.forEach((r) => { ev += Number(r.eventos); ord += Number(r.pedidos); console.log('FUNNEL_DIA ' + r.data + ' eventos=' + r.eventos + ' pedidos=' + r.pedidos + ' diff=' + (Number(r.eventos) - Number(r.pedidos))); });
const diff = ev - ord;
let pct, alert;
if (ord === 0) { pct = ev === 0 ? 0 : 100; alert = ev !== 0; } else { pct = Math.abs(diff) / ord * 100; alert = pct > 5; }
const volumeBaixo = ord < 20;
console.log('FUNNEL_RESULT janela=' + dia + '+' + dias + 'd SP eventos=' + ev + ' pedidos=' + ord + ' diff=' + diff + ' diffPct=' + pct.toFixed(2) + (volumeBaixo ? ' volume_baixo=<20_socobre_pct_volatil' : ''));
console.log('FUNNEL_ACEITE ' + (!alert ? 'SIM diffPct<=5' : 'NAO ALERTA_RF6 diffPct>5'));
await db.close();
process.exit(alert ? 1 : 0);
