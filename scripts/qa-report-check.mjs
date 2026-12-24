#!/usr/bin/env node
/**
 * Regressão QA: contagem de ingressos x pedidos nos relatórios e fronteira de data do CSV.
 *
 * Sobe um servidor de produção local ISOLADO (banco .local-db-qa-report, porta de
 * banco 54332, app 3103), semeia pedidos com vários ingressos por pedido e confere:
 *  1. o relatório JSON expõe pedidos E ingressos canônicos (P0-3/CA-6):
 *     paidOrders, paidTickets, checkedInOrders, checkedInTickets;
 *  2. o CSV do relatório tem as 6 colunas canônicas e a mesma contagem;
 *  3. a janela do CSV cruza mês/ano sem perder dia;
 *  4. o CSV de pedidos respeita from/to inclusivos (fronteira do dia);
 *  5. CA-8: pedido de 1 assento no dia seguinte = 1 pedido = 1 ingresso;
 *  6. resumo (período all) mantém paidOrders e acrescenta paidTickets.
 *
 * Uso: node scripts/qa-report-check.mjs   (exit 1 se algum check falhar)
 * Não altera app/: apenas lê os endpoints como um cliente admin.
 */
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { connect } from 'node:net';
import pg from 'pg';

const ROOT = process.cwd();
const APP_PORT = 3103;
const DB_PORT = 54332;
const BASE = 'http://localhost:' + APP_PORT;
const DB_DIR = '.local-db-qa-report';
const WRAPPER = '.qa-report-server.cmd';
const LOG = '.qa-report-server.log';
const ERRLOG = '.qa-report-server.err';
const TOKEN = 'qa-report-admin-token-000000000000000000';
const DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:' + DB_PORT + '/postgres';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const results = [];
function check(name, ok, proof) {
  results.push({ name, ok: Boolean(ok) });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + ' | ' + proof);
}

function portFree(port) {
  return new Promise((resolve) => {
    const socket = connect({ port, host: '127.0.0.1' });
    socket.once('connect', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => resolve(true));
  });
}

async function main() {
  for (const [port, label] of [[APP_PORT, 'app'], [DB_PORT, 'banco']]) {
    if (!(await portFree(port))) throw new Error('Porta ' + port + ' (' + label + ') já está em uso; encerre antes de rodar.');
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
      RATE_LIMIT_SECRET: 'qa-report-rate-limit-secret-00000000000',
      PGPOOL_MAX: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let log = '';
  server.stdout.on('data', (chunk) => { log += chunk; });
  server.stderr.on('data', (chunk) => { log += chunk; });

  let db;
  try {
    let up = false;
    for (let i = 0; i < 90; i += 1) {
      try {
        const response = await fetch(BASE + '/');
        if (response.ok) { up = true; break; }
      } catch { /* subindo */ }
      await sleep(1000);
    }
    if (!up) throw new Error('servidor não subiu: ' + log.slice(-800));
    console.log('Servidor isolado no ar em ' + BASE);

    // Conexão externa ao PGlite: o socket único pode resetar; reabre e tenta de novo.
    for (let attempt = 1; ; attempt += 1) {
      db = new pg.Client({ connectionString: DATABASE_URL });
      try {
        await db.connect();
        break;
      } catch (error) {
        await db.end().catch(() => undefined);
        if (attempt >= 5) throw error;
        await sleep(1000 * attempt);
      }
    }

    // ---- Semeadura ---------------------------------------------------------
    // Sessão única em 2027-01-10 20:00 (São Paulo).
    await db.query(
      "INSERT INTO cinema_screenings (id, title, starts_at, seat_capacity, sales_enabled) VALUES ('10-01-2027-20h00', 'Sessão QA relatório', '2027-01-10T23:00:00Z', 12, TRUE) ON CONFLICT (id) DO NOTHING",
    );
    const orders = [
      // [id, totalCents, paidAt, checkedInAt, ingressos] - A e B dentro do dia 10, C e D fora.
      ['00000000-0000-4000-8000-000000000001', 8000, '2027-01-10T03:00:00Z', '2027-01-10T13:00:00Z', 2], // 00:00 SP no início do dia
      ['00000000-0000-4000-8000-000000000002', 8000, '2027-01-11T02:59:59Z', '2027-01-11T02:59:59Z', 2], // 23:59:59 SP no fim do dia
      ['00000000-0000-4000-8000-000000000003', 4000, '2027-01-11T03:00:00Z', '2027-01-11T03:00:00Z', 1], // 00:00 SP do dia seguinte
      ['00000000-0000-4000-8000-000000000004', 4000, '2027-01-10T02:59:59Z', '2027-01-10T02:59:59Z', 1], // 23:59:59 SP do dia anterior
    ];
    let seat = 0;
    for (const [id, total, paidAt, checkedAt, tickets] of orders) {
      await db.query(
        "INSERT INTO cinema_orders (id, idempotency_key, request_hash, screening_id, buyer_name, buyer_phone, data_notice_accepted_at, status, payment_method, total_cents, expires_at, paid_at, checked_in_at) VALUES ($1, $2, repeat('a', 64), '10-01-2027-20h00', 'QA', '14999999999', NOW(), 'paid', 'counter', $3, NOW() + interval '1 day', $4, $5)",
        [id, randomUUID(), total, paidAt, checkedAt],
      );
      for (let ticket = 0; ticket < tickets; ticket += 1) {
        seat += 1;
        const code = 'A' + seat;
        await db.query(
          "INSERT INTO cinema_seats (screening_id, seat_code, state, reservation_order_id, ticket_type, price_cents) VALUES ('10-01-2027-20h00', $1, 'sold', $2, 'full', 4000)",
          [code, id],
        );
        await db.query(
          "INSERT INTO cinema_order_items (order_id, screening_id, seat_code, ticket_type, price_cents) VALUES ($1, '10-01-2027-20h00', $2, 'full', 4000)",
          [id, code],
        );
      }
    }
    console.log('Semeado: 6 ingressos, 4 pedidos pagos (2 no dia 10, 1 antes, 1 depois).');

    const admin = { headers: { Authorization: 'Bearer ' + TOKEN } };
    const json = async (path) => (await fetch(BASE + path, admin)).json();
    const csv = async (path) => (await fetch(BASE + path, admin)).text();

    // ---- 1) Relatório JSON canônico (P0-3): pedidos x ingressos -------------
    const day = await json('/api/admin/relatorio?dia=2027-01-10');
    check(
      'Relatório do dia separa pedidos de ingressos (pagos e retirados)',
      day.paidOrders === 2 && day.paidTickets === 4 && day.checkedInOrders === 2 && day.checkedInTickets === 4 && day.revenueCents === 16000,
      JSON.stringify({ paidOrders: day.paidOrders, paidTickets: day.paidTickets, checkedInOrders: day.checkedInOrders, checkedInTickets: day.checkedInTickets, receita: day.revenueCents }) +
        ' (esperado paidOrders=2, paidTickets=4, checkedInOrders=2, checkedInTickets=4, receita=16000)',
    );

    // ---- 2) CSV do relatório: mesma contagem --------------------------------
    const dayCsv = (await csv('/api/admin/relatorio?format=csv&dia=2027-01-10&dias=1')).replace(/^\uFEFF/, '').trim().split('\r\n');
    const dayCells = (dayCsv[1] ?? '').split(';');
    check(
      'CSV do relatório traz a contagem de ingressos',
      dayCsv[0] === 'data;receita_centavos;pedidos_pagos;ingressos_pagos;pedidos_retirados;ingressos_retirados' &&
        dayCells[0] === '2027-01-10' && dayCells[1] === '16000' && dayCells[2] === '2' && dayCells[3] === '4' && dayCells[4] === '2' && dayCells[5] === '4',
      dayCsv.join(' / ') + ' (esperado cabecalho canonico 6 colunas; 2027-01-10;16000;2;4;2;4)',
    );

    // ---- 3) Janela do CSV cruza mês/ano -------------------------------------
    const monthCsv = (await csv('/api/admin/relatorio?format=csv&dia=2027-01-31&dias=2')).replace(/^\uFEFF/, '').trim().split('\r\n');
    const monthDates = monthCsv.slice(1).map((line) => line.split(';')[0]);
    check(
      'Janela do CSV cruza o mês sem perder dia',
      monthCsv.length === 3 && monthDates[0] === '2027-01-31' && monthDates[1] === '2027-02-01',
      monthDates.join(','),
    );

    // ---- 4) CSV de pedidos: from/to inclusivos no dia de São Paulo ----------
    const inDay = (await csv('/api/admin/pedidos?format=csv&from=2027-01-10&to=2027-01-10')).replace(/^\uFEFF/, '').trim().split('\r\n');
    const nextDay = (await csv('/api/admin/pedidos?format=csv&from=2027-01-11&to=2027-01-11')).replace(/^\uFEFF/, '').trim().split('\r\n');
    check(
      'CSV de pedidos inclui os dois extremos do dia e exclui o dia seguinte',
      inDay.length === 5 && nextDay.length === 1,
      'dia 10=' + (inDay.length - 1) + ' pedidos, dia 11=' + (nextDay.length - 1) + ' pedidos (esperado 4 e 0)',
    );

    // ---- 5) CA-8: pedido de 1 assento = 1 pedido = 1 ingresso --------------
    const next = await json('/api/admin/relatorio?dia=2027-01-11');
    check(
      'Dia seguinte com pedido unico de 1 ingresso (CA-8)',
      next.paidOrders === 1 && next.paidTickets === 1 && next.checkedInOrders === 1 && next.checkedInTickets === 1 && next.revenueCents === 4000,
      JSON.stringify({ paidOrders: next.paidOrders, paidTickets: next.paidTickets, checkedInOrders: next.checkedInOrders, checkedInTickets: next.checkedInTickets, receita: next.revenueCents }) +
        ' (esperado 1, 1, 1, 1, receita=4000)',
    );

    // ---- 6) Resumo: paidOrders mantido + paidTickets (spec P0-3 §3) --------
    const summary = await json('/api/admin/resumo?periodo=all');
    check(
      'Resumo expoe paidTickets sem quebrar paidOrders',
      summary.paidOrders === 4 && summary.paidTickets === 6,
      JSON.stringify({ paidOrders: summary.paidOrders, paidTickets: summary.paidTickets }) + ' (esperado paidOrders=4, paidTickets=6)',
    );
  } finally {
    if (db) await db.end().catch(() => undefined);
    spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    await sleep(1000);
    await rm(DB_DIR, { recursive: true, force: true }).catch(() => undefined);
    await rm(WRAPPER, { force: true }).catch(() => undefined);
    await rm(LOG, { force: true }).catch(() => undefined);
    await rm(ERRLOG, { force: true }).catch(() => undefined);
  }

  const failed = results.filter((item) => !item.ok).length;
  console.log('\nRESULTADO: ' + (results.length - failed) + '/' + results.length + ' verificações passaram' + (failed ? ' — ' + failed + ' FALHARAM' : ' — TUDO OK'));
  process.exitCode = failed ? 1 : 0;
}

main().catch((error) => {
  console.error('ERRO: ' + String(error).slice(0, 600));
  process.exitCode = 1;
});
