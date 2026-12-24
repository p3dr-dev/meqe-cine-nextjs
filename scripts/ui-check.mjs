#!/usr/bin/env node
/**
 * Teste de navegador dos fluxos client-only e do painel:
 * - checkout pré-preenchido pela conta logada e comprovante da pré-reserva;
 * - lista de reservas salvas em /reserva (entrada válida + "não encontrada" com Remover);
 * - seção da conta em /reserva (chips de status e cancelamento sob "Ativas");
 * - /admin (busca/filtro de contas, papéis, auditoria e Bilheteria).
 * Roda contra um servidor em execução, como o test:e2e.
 * Uso: CINEMA_ADMIN_TOKEN=<token> node scripts/ui-check.mjs
 * Requer o Edge instalado (playwright-core usa o navegador do sistema).
 */
import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const BASE = process.env.E2E_BASE_URL ?? process.env.APP_BASE_URL ?? 'http://localhost:3000';
const TOKEN = process.env.CINEMA_ADMIN_TOKEN;
if (!TOKEN || TOKEN.length < 32) {
  console.error('Defina CINEMA_ADMIN_TOKEN (32+ caracteres) para rodar o teste de UI.');
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// O PGlite local expõe um socket único: reabre e tenta de novo em ECONNRESET.

async function clearRateLimits() {
  if (!process.env.DATABASE_URL) {
    console.warn('AVISO: DATABASE_URL não definida; limites de tentativas podem bloquear o teste.');
    return;
  }
  for (let attempt = 1; ; attempt += 1) {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
    try {
      await pool.query('DELETE FROM cinema_admin_login_rate_limits');
      await pool.query('DELETE FROM cinema_reservation_rate_limits');
      console.log('INFO | janelas de limite de tentativas zeradas');
      return;
    } catch (error) {
      const transient = String(error).includes('ECONNRESET') || String(error).includes('Connection terminated');
      if (attempt >= 5 || !transient) throw error;
      await sleep(1000 * 2 ** (attempt - 1));
    } finally {
      await pool.end();
    }
  }
}
const results = [];
function check(name, ok, proof) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + ' | ' + proof);
}

const stamp = Date.now();
const accountEmail = 'ui.conta.' + stamp + '@example.com';
let accountPassword = 'senha-ui-12345';
const fakeOrderId = '11111111-1111-4111-8111-111111111111';

const admin = { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' };
const reopenedScreeningIds = new Set();

/** Escolhe uma sessão futura com pelo menos N assentos livres (e cota de meia, se exigido). */
async function pickScreening(minSeats, { requireHalf = false } = {}) {
  const managed = await (await fetch(BASE + '/api/admin/sessoes', { headers: admin })).json();
  for (const screening of managed.screenings ?? []) {
    if (screening.availableSeats < minSeats) continue;
    if (requireHalf && (screening.halfTicketsRemaining ?? 0) < 1) continue;
    if (!screening.salesEnabled) {
      const reopened = await fetch(BASE + '/api/admin/sessoes/' + encodeURIComponent(screening.id), {
        method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: true }),
      });
      if (!reopened.ok) continue;
      reopenedScreeningIds.add(screening.id);
    }
    const mapa = await (await fetch(BASE + '/api/sessoes/' + encodeURIComponent(screening.id) + '/assentos')).json();
    const seats = (mapa.seats ?? []).filter((seat) => seat.available).map((seat) => seat.seat);
    if (seats.length < minSeats) continue;
    return { screeningId: screening.id, title: screening.title, seats, halfRemaining: mapa.halfTicketsRemaining ?? 0 };
  }
  return null;
}

let browser;
let page = null;
let targetId = '';
let uiScreeningId = '';
let uiProgramScreeningId = '';
let signupId = '';
let accountDeleted = false;
try {
  await clearRateLimits();

  // Conta própria do teste (criada pela API administrativa, sem rate limit de cadastro).
  const accountResponse = await fetch(BASE + '/api/admin/contas', {
    method: 'POST',
    headers: admin,
    body: JSON.stringify({ name: 'Conta UI', email: accountEmail, password: accountPassword, phone: '14999999999' }),
  });
  check('Conta de teste criada', accountResponse.status === 201, 'HTTP ' + accountResponse.status);

  browser = await chromium.launch({ channel: 'msedge', headless: true });
  // Permissão de área de transferência para testar o botão "copiar" do comprovante.
  page = await (await browser.newContext({
    permissions: ['clipboard-read', 'clipboard-write'],
  })).newPage();
  const acceptDialog = (dialog) => void dialog.accept();
  page.on('dialog', acceptDialog);

  // Login pela tela real.
  await page.goto(BASE + '/entrar', { waitUntil: 'load' });
  await page.fill('#account-email', accountEmail);
  await page.fill('#account-password', accountPassword);
  await page.locator('form.auth-panel button[type=submit]').click();
  await page.waitForURL('**/conta', { timeout: 15000 });
  check('Login pela tela /entrar', page.url().endsWith('/conta'), page.url());

  // Fluxo 0: checkout pré-preenchido pela conta (a sessão é escolhida pela lista administrativa).
  const picked = await pickScreening(1);
  const alvo = picked ? { screeningId: picked.screeningId, title: picked.title, seat: picked.seats[0] } : null;
  check('Sessão com assento livre para o checkout', !!alvo, JSON.stringify(alvo));
  if (!alvo) throw new Error('nenhuma sessão futura com assento livre');

  const itens = encodeURIComponent(JSON.stringify([{ seat: alvo.seat, type: 'full', halfConfirmed: false }]));
  await page.goto(BASE + '/sessao/' + encodeURIComponent(alvo.screeningId) + '/checkout?itens=' + itens, { waitUntil: 'load' });
  await page.locator('#name').waitFor({ timeout: 15000 });
  await page.waitForFunction(
    () => ['name', 'phone', 'email'].every((id) => document.querySelector('#' + id)?.value),
    undefined,
    { timeout: 15000 },
  );
  const prefill = await page.evaluate(() => ({
    name: document.querySelector('#name').value,
    phone: document.querySelector('#phone').value,
    email: document.querySelector('#email').value,
  }));
  check(
    'Checkout pré-preenchido com a conta logada',
    prefill.name === 'Conta UI' && prefill.email === accountEmail && prefill.phone !== '',
    JSON.stringify(prefill),
  );

  await page.check('.consent-label input[type=checkbox]');
  await page.getByRole('button', { name: /Reservar por 15 minutos/ }).click();
  // A comemoração aparece por alguns segundos antes do comprovante.
  const celebration = page.getByRole('status', { name: 'Pré-reserva confirmada' });
  await celebration.waitFor({ timeout: 10000 });
  const celebrationText = await celebration.innerText();
  check(
    'Tela de comemoração antes do comprovante',
    celebrationText.includes('Pague na bilheteria em até 15 minutos'),
    celebrationText.replace(/\n/g, ' | ').slice(0, 120),
  );
  await page.waitForURL(/\/reserva\/[0-9a-f-]{36}$/, { timeout: 20000 });
  await page.getByText('Pré-reserva criada').first().waitFor({ timeout: 15000 });
  const createdId = page.url().split('/').pop();
  check('Checkout cria a pré-reserva e abre o comprovante', !!createdId, page.url());

  // Botão copiar do comprovante (clipboard concedido no contexto).
  await page.getByRole('button', { name: 'copiar' }).click();
  await page.getByRole('button', { name: 'copiado!' }).waitFor({ timeout: 5000 });
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  check('Copiar código da reserva', clipboard === createdId, 'clipboard=' + clipboard);

  const receiptResponse = page.waitForResponse((item) => item.url().includes('/api/pedidos/' + createdId));
  await page.getByRole('button', { name: 'Atualizar status' }).click();
  await receiptResponse;
  check('Comprovante atualiza o status', true, 'GET /api/pedidos/' + createdId);

  // Fluxo 1: lista de reservas salvas no aparelho (o comprovante já salvou a reserva).
  await page.evaluate((fake) => {
    const ids = JSON.parse(localStorage.getItem('meqe-cine-orders') ?? '[]');
    localStorage.setItem('meqe-cine-orders', JSON.stringify([...ids, fake]));
  }, fakeOrderId);
  await page.goto(BASE + '/reserva', { waitUntil: 'load' });
  await page.getByText('Reserva não encontrada').waitFor({ timeout: 15000 });

  const cards = await page.locator('.ticket-card').allInnerTexts();
  check('Reserva válida aparece na lista salva', cards.some((text) => text.includes(alvo.title)), 'título=' + alvo.title);
  check(
    'Entrada não encontrada aparece com Remover',
    cards.some((text) => text.includes('Reserva não encontrada') && text.includes(fakeOrderId) && text.includes('Remover')),
    'id=' + fakeOrderId,
  );

  await page.locator('.ticket-card', { hasText: 'Reserva não encontrada' }).getByRole('button', { name: 'Remover' }).click();
  await sleep(400);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('meqe-cine-orders') ?? '[]'));
  const missingGone = (await page.getByText('Reserva não encontrada').count()) === 0;
  check('Remover apaga só a entrada não encontrada', missingGone && stored.length === 1 && stored[0] === createdId, 'restante=' + JSON.stringify(stored));

  // "Abrir" do cartão salvo no aparelho leva ao comprovante (último cartão: a lista vem depois da conta).
  await page.locator('.ticket-card', { hasText: alvo.title }).last().getByRole('link', { name: 'Abrir' }).click();
  await page.waitForURL('**/reserva/' + createdId, { timeout: 15000 });
  await page.getByText('Pré-reserva criada').first().waitFor({ timeout: 15000 });
  check('Abrir da lista salva abre o comprovante', true, page.url());
  await page.goto(BASE + '/reserva', { waitUntil: 'load' });

  // Consulta por código: inválido mostra erro; válido abre o comprovante.
  const lookup = page.locator('.reserve-lookup input');
  await lookup.fill('abc');
  await page.locator('.reserve-lookup button').click();
  const lookupError = await page.locator('p.error[role=alert]').first().innerText({ timeout: 10000 });
  check('Consulta por código inválido mostra erro', lookupError.includes('código da reserva'), 'erro="' + lookupError + '"');

  await lookup.fill(createdId);
  await page.locator('.reserve-lookup button').click();
  await page.waitForURL('**/reserva/' + createdId, { timeout: 15000 });
  await page.getByText('Pré-reserva criada').first().waitFor({ timeout: 15000 });
  check('Consulta por código válido abre o comprovante', page.url().endsWith('/reserva/' + createdId), page.url());
  await page.goto(BASE + '/reserva', { waitUntil: 'load' });
  await page.locator('.reserve-lookup input').fill(BASE + '/reserva/' + createdId);
  await page.locator('.reserve-lookup button').click();
  await page.waitForURL('**/reserva/' + createdId, { timeout: 15000 });
  check('Consulta por link completo abre o comprovante', true, page.url());
  await page.goto(BASE + '/reserva', { waitUntil: 'load' });

  // Limpar lista: apaga o restante salvo no aparelho.
  await page.getByRole('button', { name: 'Limpar lista' }).click();
  await page.getByText('Nenhuma reserva salva ainda.').waitFor({ timeout: 10000 });
  const storedAfterClear = await page.evaluate(() => localStorage.getItem('meqe-cine-orders'));
  check('Limpar lista apaga as reservas salvas', storedAfterClear === null, 'localStorage=' + JSON.stringify(storedAfterClear));

  // Fluxo 2: seção da conta (chips de status e cancelamento sob "Ativas").
  await page.reload({ waitUntil: 'load' });
  await page.getByText('Da sua conta').waitFor({ timeout: 15000 });
  await page.getByRole('button', { name: /^Ativas/ }).waitFor({ timeout: 15000 });
  const chipLabels = await page.locator('.admin-filters .chip').allInnerTexts();
  check('Chips de status da conta visíveis', chipLabels.some((text) => text.startsWith('Ativas')), chipLabels.join(' · '));

  await page.getByRole('button', { name: /^Ativas/ }).click();
  await page.locator('.ticket-card', { hasText: 'Pré-reserva ativa' }).first().waitFor({ timeout: 15000 });
  const accountCard = await page.locator('.ticket-card', { hasText: 'Pré-reserva ativa' }).first().innerText();
  check('Filtro Ativas mostra a pré-reserva do checkout', accountCard.includes(alvo.title), accountCard.replace(/\n/g, ' | '));

  await page.locator('.ticket-card', { hasText: 'Pré-reserva ativa' }).first().getByRole('link', { name: 'Abrir' }).click();
  await page.waitForURL(/\/reserva\/[0-9a-f-]{36}$/, { timeout: 15000 });
  check('Abrir reserva da conta abre o comprovante', true, page.url());
  await page.goto(BASE + '/reserva', { waitUntil: 'load' });
  await page.getByRole('button', { name: /^Ativas/ }).waitFor({ timeout: 15000 });
  await page.getByRole('button', { name: /^Ativas/ }).click();
  await page.locator('.ticket-card', { hasText: 'Pré-reserva ativa' }).first().waitFor({ timeout: 15000 });

  const cancelResponse = page.waitForResponse(
    (item) => item.url().includes('/api/minhas-reservas/') && item.request().method() === 'DELETE',
  );
  await page.locator('.ticket-card', { hasText: 'Pré-reserva ativa' }).first().getByRole('button', { name: 'Cancelar' }).click();
  await cancelResponse;
  await page.waitForFunction(
    () => [...document.querySelectorAll('.admin-filters .chip')].some((chip) => chip.textContent.startsWith('Ativas (0)')),
    undefined,
    { timeout: 15000 },
  );
  // O cartão da conta some (a lista salva no aparelho é outra e pode continuar mostrando o pedido).
  const accountHeld = await page.getByRole('button', { name: 'Cancelar' }).count();
  const chipTexts = await page.locator('.admin-filters .chip').allInnerTexts();
  check(
    'Cancelar sob Ativas remove o cartão',
    accountHeld === 0 && chipTexts.some((text) => text.startsWith('Ativas (0)')),
    'botões Cancelar=' + accountHeld + ', chips=' + chipTexts.join(' · '),
  );

  const mapa = await (await fetch(BASE + '/api/sessoes/' + encodeURIComponent(alvo.screeningId) + '/assentos')).json();
  const seat = (mapa.seats ?? []).find((item) => item.seat === alvo.seat);
  check('Assento liberado após cancelamento', seat?.available === true, alvo.seat + ' disponível=' + seat?.available);

  // Fluxo 3: painel administrativo (login por conta, busca, filtro de papel e promover/rebaixar).
  const targetEmail = 'ui.alvo.' + stamp + '@example.com';
  const target = await fetch(BASE + '/api/admin/contas', {
    method: 'POST',
    headers: admin,
    body: JSON.stringify({ name: 'Alvo UI', email: targetEmail, password: 'senha-alvo-123' }),
  });
  targetId = (await target.json().catch(() => ({})))?.user?.id ?? '';
  check('Conta alvo criada para o painel', target.status === 201 && !!targetId, 'HTTP ' + target.status);

  await page.goto(BASE + '/admin', { waitUntil: 'load' });
  await page.locator('#admin-contas').waitFor({ timeout: 20000 });
  check('Painel admin abre com a conta logada', true, page.url());

  const refreshResponse = page.waitForResponse((item) => item.url().includes('/api/admin/resumo?periodo='));
  await page.getByRole('button', { name: 'Atualizar' }).click();
  await refreshResponse;
  check('Botão Atualizar recarrega o painel', true, 'resumo recarregado');

  // Relatório do painel: alterna Hoje / 7 dias e o CSV acompanha o período.
  const dailyReport = page.locator('.daily-report');
  const weekReport = page.waitForResponse((item) => item.url().includes('/api/admin/relatorio?dias=7'));
  await dailyReport.getByRole('button', { name: '7 dias' }).click();
  await weekReport;
  await sleep(300);
  const weekReportText = await dailyReport.innerText();
  const weekCsvHref = await dailyReport.locator('a', { hasText: 'Exportar CSV' }).getAttribute('href');
  check(
    'Relatório do painel alterna Hoje/7 dias',
    weekReportText.includes('Últimos 7 dias') && (weekCsvHref ?? '').includes('dias=7'),
    weekReportText.split('\n')[0] + ', csv=' + weekCsvHref,
  );

  const [reportDownload] = await Promise.all([
    page.waitForEvent('download'),
    dailyReport.locator('a', { hasText: 'Exportar CSV' }).click(),
  ]);
  const reportCsvLines = (await readFile(await reportDownload.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n');
  check(
    'CSV do relatório respeita o período',
    reportDownload.url().includes('dias=7') &&
      reportCsvLines[0] === 'data;receita_centavos;pedidos_pagos;ingressos_pagos;pedidos_retirados;ingressos_retirados' &&
      reportCsvLines.length === 8,
    'url=' + reportDownload.url().replace(BASE, '') + ', linhas=' + (reportCsvLines.length - 1),
  );
  const todayReport = page.waitForResponse((item) => item.url().includes('/api/admin/relatorio?dias=1'));
  await dailyReport.getByRole('button', { name: 'Hoje' }).click();
  await todayReport;

  const [todayReportDownload] = await Promise.all([
    page.waitForEvent('download'),
    dailyReport.locator('a', { hasText: 'Exportar CSV' }).click(),
  ]);
  const todayReportLines = (await readFile(await todayReportDownload.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n');
  check(
    'CSV do relatório com o dia atual',
    todayReportDownload.url().includes('dias=1') && todayReportLines.length === 2 &&
      todayReportLines[0] === 'data;receita_centavos;pedidos_pagos;ingressos_pagos;pedidos_retirados;ingressos_retirados',
    'url=' + todayReportDownload.url().replace(BASE, '') + ', linhas=' + (todayReportLines.length - 1),
  );

  // Chips de período do Resumo: cada clique recarrega os KPIs do servidor.
  await page.waitForFunction(
    () => [...document.querySelectorAll('.admin-kpis .kpi strong')].every((element) => /\d/.test(element.textContent ?? '')),
    undefined,
    { timeout: 15000 },
  );
  const kpiValue = (index) => page.locator('.admin-kpis .kpi strong').nth(index).innerText();
  const paidNumber = async (index) => Number((await kpiValue(index)).replace(/\D/g, ''));
  const allPaid = await paidNumber(2);
  // Atalhos de teclado do painel: Alt+1..4 focam busca de sessões, busca de pedidos, ordenação e CSV.
  for (const [key, id] of [['1', 'screening-search'], ['2', 'order-search'], ['3', 'order-sort'], ['4', 'order-csv']]) {
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.keyboard.press('Alt+' + key);
    const focusedId = await page.evaluate(() => document.activeElement?.id ?? null);
    check('Atalho Alt+' + key + ' foca #' + id, focusedId === id, 'foco=' + focusedId);
  }

  // Subnav: o link salta para a seção correspondente.
  await page.locator('.admin-subnav').getByRole('link', { name: 'Pedidos' }).click();
  const jumped = await page.waitForFunction(() => {
    const rect = document.querySelector('#admin-orders')?.getBoundingClientRect();
    return !!rect && rect.top >= 0 && rect.top < window.innerHeight;
  }, undefined, { timeout: 10000 }).then(() => true).catch(() => false);
  check('Subnav salta para a seção de pedidos', jumped, 'hash=' + (await page.evaluate(() => location.hash)));

  // Caminho de erro do login do painel (contexto separado, sem sessão).
  const loginContext = await browser.newContext();
  try {
    const loginPage = await loginContext.newPage();
    await loginPage.goto(BASE + '/admin', { waitUntil: 'load' });
    await loginPage.locator('#account-login-email').waitFor({ timeout: 15000 });
    await loginPage.fill('#account-login-email', accountEmail);
    await loginPage.fill('#account-login-password', 'senha-errada-123');
    await loginPage.getByRole('button', { name: 'Entrar' }).click();
    const loginError = await loginPage.locator('p.error').first().innerText({ timeout: 15000 });

  if (process.env.DATABASE_URL) {
    // A 6ª tentativa na mesma janela é bloqueada.
    for (let i = 0; i < 5; i += 1) {
      await loginPage.fill('#account-login-password', 'senha-errada-' + i);
      await loginPage.getByRole('button', { name: 'Entrar' }).click();
      await loginPage.locator('p.error').first().waitFor({ timeout: 10000 });
    }
    const limitError = await loginPage.locator('p.error').first().innerText();
    check('Login do painel bloqueia após muitas tentativas', limitError.includes('Muitas tentativas'), 'erro=' + limitError);
    await clearRateLimits();
  }
    check('Login do painel recusa credenciais inválidas', loginError.includes('inválidos'), 'erro="' + loginError + '"');
  } finally {
    await loginContext.close();
  }

  const periodChips = page.getByRole('group', { name: 'Período do resumo' });
  const loadPeriod = async (label, period) => {
    const response = page.waitForResponse((item) => item.url().includes('/api/admin/resumo?periodo=' + period));
    await periodChips.getByRole('button', { name: label }).click();
    await response;
    await sleep(300);
  };
  await loadPeriod('Hoje', 'today');
  const todayPaid = await paidNumber(2);
  await loadPeriod('Semana', 'week');
  const weekPaid = await paidNumber(2);
  await loadPeriod('Tudo', 'all');
  const backPaid = await paidNumber(2);
  check(
    'Chips de período recarregam o Resumo',
    todayPaid <= weekPaid && weekPaid <= allPaid && backPaid === allPaid,
    'hoje=' + todayPaid + ', semana=' + weekPaid + ', tudo=' + allPaid + ' -> ' + backPaid,
  );

  await page.fill('#account-search', targetEmail);
  await page.waitForFunction(
    () => document.querySelectorAll('#admin-contas .account-list li').length === 1,
    undefined,
    { timeout: 15000 },
  );
  const searchRows = await page.locator('#admin-contas .account-list li').allInnerTexts();
  check('Busca de contas filtra no servidor', searchRows.length === 1 && searchRows[0].includes(targetEmail), 'linhas=' + searchRows.length);

  const clearSearchResp = page.waitForResponse((item) => item.url().includes('/api/admin/contas'), { timeout: 5000 });
  await page.fill('#account-search', '');
  await clearSearchResp.catch(() => undefined);
  // "Todas" também existe nos chips da auditoria: restringe ao grupo do papel.
  const roleChips = page.getByRole('group', { name: 'Filtrar contas por papel' });
  const clientesResp = page.waitForResponse((item) => item.url().includes('/api/admin/contas'), { timeout: 5000 });
  await roleChips.getByRole('button', { name: /^Clientes/ }).click();
  await clientesResp.catch(() => undefined);
  const customerRows = await page.locator('#admin-contas .account-list li').allInnerTexts();
  check('Filtro Clientes mostra só clientes', customerRows.length > 0 && customerRows.every((text) => text.includes('CLIENTE')), 'linhas=' + customerRows.length);
  const equipeResp = page.waitForResponse((item) => item.url().includes('/api/admin/contas'), { timeout: 5000 });
  await roleChips.getByRole('button', { name: /^Equipe/ }).click();
  await equipeResp.catch(() => undefined);
  const teamRows = await page.locator('#admin-contas .account-list li').allInnerTexts();
  check('Filtro Equipe mostra só equipe', teamRows.length > 0 && teamRows.every((text) => text.includes('EQUIPE')), 'linhas=' + teamRows.length);

  // Exportar CSV das contas: a URL e o conteúdo refletem o filtro de papel ativo.
  const accountsCsvLink = page.locator('#admin-contas .admin-toolbar a', { hasText: 'Exportar CSV' });
  const [download] = await Promise.all([page.waitForEvent('download'), accountsCsvLink.click()]);
  const downloadUrl = download.url();
  const csvLines = (await readFile(await download.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n');
  const csvRoles = csvLines.slice(1).map((line) => line.split(';')[2]);
  check(
    'Exportar CSV das contas respeita o filtro',
    downloadUrl.includes('format=csv') && downloadUrl.includes('role=admin') &&
      csvLines[0] === 'nome;email;papel;criada_em;sessoes_ativas' &&
      csvRoles.length > 0 && csvRoles.every((role) => role === 'equipe'),
    'url=' + downloadUrl.replace(BASE, '') + ', linhas=' + csvRoles.length,
  );
  const todasResp = page.waitForResponse((item) => item.url().includes('/api/admin/contas'), { timeout: 5000 });
  await roleChips.getByRole('button', { name: /^Todas/ }).click();
  await todasResp.catch(() => undefined);

  // Ordenação da lista de contas (feita no servidor).
  const accountEmails = () => page.locator('#admin-contas .account-list li small').allInnerTexts();
  const beforeSort = await accountEmails();
  const nameResponse = page.waitForResponse((item) => item.url().includes('/api/admin/contas?') && item.url().includes('sort=name'));
  await page.selectOption('#account-sort', 'name');
  await nameResponse;
  await sleep(300);
  const afterSort = await accountEmails();
  check(
    'Ordenação por nome na lista de contas',
    afterSort.length > 1 && beforeSort.join(',') !== afterSort.join(','),
    'primeira antes=' + beforeSort[0] + ', depois=' + afterSort[0],
  );

  const roleResponse = page.waitForResponse((item) => item.url().includes('/api/admin/contas?') && item.url().includes('sort=role'));
  await page.selectOption('#account-sort', 'role');
  await roleResponse;
  await sleep(300);
  const listedRoles = await page.locator('#admin-contas .account-list li .pill').allInnerTexts();
  check(
    'Ordenação por papel põe a equipe primeiro',
    listedRoles.length > 0 && (listedRoles.indexOf('CLIENTE') === -1 || listedRoles.lastIndexOf('EQUIPE') < listedRoles.indexOf('CLIENTE')),
    'papéis=' + [...new Set(listedRoles)].join(',') + ', primeiro=' + listedRoles[0],
  );
  await page.selectOption('#account-sort', 'recent');
  await sleep(500);

  // CSV de contas com busca ativa.
  await page.fill('#account-search', targetEmail);
  await page.waitForFunction(
    (email) => [...document.querySelectorAll('#admin-contas .account-list li')].some((li) => li.innerText.includes(email)),
    targetEmail,
    { timeout: 15000 },
  );
  const [searchDownload] = await Promise.all([page.waitForEvent('download'), accountsCsvLink.click()]);
  const searchCsvLines = (await readFile(await searchDownload.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n');
  check(
    'CSV de contas com busca ativa',
    searchDownload.url().includes('q=' + encodeURIComponent(targetEmail)) &&
      searchCsvLines.length === 2 && searchCsvLines[1].includes(targetEmail),
    'url=' + searchDownload.url().replace(BASE, '') + ', linhas=' + (searchCsvLines.length - 1),
  );
  await page.fill('#account-search', '');
  await sleep(700);

  // Carregar mais: a lista de contas cresce além da primeira página (25).
  const accountsMore = page.locator('#admin-contas > .account-more button');
  await accountsMore.waitFor({ timeout: 15000 });
  const accountsBeforeMore = await page.locator('#admin-contas .account-list li').count();
  await accountsMore.click();
  await page.waitForFunction(
    (loaded) => document.querySelectorAll('#admin-contas .account-list li').length > loaded,
    accountsBeforeMore,
    { timeout: 15000 },
  );
  const accountsAfterMore = await page.locator('#admin-contas .account-list li').count();
  // Filtros combinados: busca + papel + ordenação.
  await page.fill('#account-search', targetEmail);
  await page.waitForFunction(
    (email) => [...document.querySelectorAll('#admin-contas .account-list li')].some((li) => li.innerText.includes(email)),
    targetEmail,
    { timeout: 15000 },
  );
  await roleChips.getByRole('button', { name: /^Equipe/ }).click();
  await page.selectOption('#account-sort', 'name');
  await sleep(800);
  const combinedRows = await page.locator('#admin-contas .account-list li').allInnerTexts();
  check(
    'Filtros combinados de contas',
    combinedRows.length === 1 && combinedRows[0].includes(targetEmail),
    'linhas=' + combinedRows.length,
  );
  await page.fill('#account-search', '');
  await roleChips.getByRole('button', { name: /^Todas/ }).click();
  await page.selectOption('#account-sort', 'recent');
  await sleep(700);

  check('Carregar mais das contas', accountsAfterMore > accountsBeforeMore, accountsBeforeMore + ' -> ' + accountsAfterMore);

  await page.fill('#account-search', targetEmail);
  await page.waitForFunction(
    () => document.querySelectorAll('#admin-contas .account-list li').length === 1,
    undefined,
    { timeout: 15000 },
  );
  const targetRow = () => page.locator('#admin-contas .account-list li', { hasText: targetEmail });
  await targetRow().getByRole('button', { name: 'Rebaixar' }).click();
  await targetRow().getByRole('button', { name: 'Promover' }).waitFor({ timeout: 15000 });
  check('Rebaixar papel pela lista', (await targetRow().innerText()).includes('CLIENTE'), 'papel agora CLIENTE');
  await targetRow().getByRole('button', { name: 'Promover' }).click();
  await targetRow().getByRole('button', { name: 'Rebaixar' }).waitFor({ timeout: 15000 });
  check('Promover papel pela lista', (await targetRow().innerText()).includes('EQUIPE'), 'papel agora EQUIPE');

  // Contas: criar administrador pelo formulário e excluir pela lista.
  const newAdminEmail = 'ui.novo.' + stamp + '@example.com';
  await page.locator('#admin-contas details summary', { hasText: 'Criar conta de administrador' }).click();
  await page.fill('#new-account-name', 'Novo Admin UI');
  await page.fill('#new-account-email', newAdminEmail);
  await page.fill('#new-account-password', 'senha-novo-12345');
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await page.getByText('Conta de administrador criada para ' + newAdminEmail + '.').waitFor({ timeout: 15000 });
  check('Criar conta de administrador pelo formulário', true, newAdminEmail);

  await page.fill('#account-search', newAdminEmail);
  // A lista anterior também tem 1 linha: espera o e-mail novo aparecer de fato.
  await page.waitForFunction(
    (email) => [...document.querySelectorAll('#admin-contas .account-list li')].some((li) => li.innerText.includes(email)),
    newAdminEmail,
    { timeout: 15000 },
  );
  const createdRow = page.locator('#admin-contas .account-list li', { hasText: newAdminEmail });
  check('Nova conta aparece na lista', (await createdRow.innerText()).includes('EQUIPE'), 'papel EQUIPE');

  await createdRow.getByRole('button', { name: 'Excluir' }).click();
  const deletedFromList = await page.waitForFunction(
    (email) => ![...document.querySelectorAll('#admin-contas .account-list li')].some((li) => li.innerText.includes(email)),
    newAdminEmail,
    { timeout: 15000 },
  ).then(() => true).catch(() => false);
  const deleteError = deletedFromList ? '' : await page.locator('p.error').first().innerText().catch(() => '');
  check('Excluir conta pela lista', deletedFromList, deletedFromList ? 'conta removida' : 'erro="' + deleteError + '"');

  // Encerrar sessões e redefinir senha de uma conta (contexto separado para a sessão antiga).
  const targetContext = await browser.newContext();
  try {
    const targetPage = await targetContext.newPage();
    await targetPage.goto(BASE + '/entrar', { waitUntil: 'load' });
    await targetPage.fill('#account-email', targetEmail);
    await targetPage.fill('#account-password', 'senha-alvo-123');
    await targetPage.locator('form.auth-panel button[type=submit]').click();
    await targetPage.waitForURL('**/conta', { timeout: 15000 });
    check('Conta alvo entra para o teste de sessões', targetPage.url().endsWith('/conta'), targetPage.url());

    await page.fill('#account-search', targetEmail);
    await page.waitForFunction(
      () => document.querySelectorAll('#admin-contas .account-list li').length === 1,
      undefined,
      { timeout: 15000 },
    );
    await page.locator('#admin-contas .account-list li').first().getByRole('button', { name: 'Encerrar sessões' }).click();
    await page.getByText('encerrada(s) para').waitFor({ timeout: 15000 });
    check('Encerrar sessões pelo painel', true, await page.locator('#admin-contas > p.success').innerText());

    const targetMe = await targetPage.evaluate(async () => (await fetch('/api/auth/me')).json());
    check('Sessão antiga é invalidada', targetMe?.user === null, 'me=' + JSON.stringify(targetMe?.user));

    const newTargetPassword = 'senha-alvo-nova-456';
    await page.fill('#reset-email', targetEmail);
    await page.fill('#reset-password', newTargetPassword);
    await page.getByRole('button', { name: 'Redefinir senha' }).click();
    await page.getByText('redefinida').waitFor({ timeout: 15000 });
    check('Redefinir senha pelo formulário', true, await page.locator('p.success').filter({ hasText: 'redefinida' }).innerText());

    // Conta inexistente mostra o erro do servidor.
    await page.fill('#reset-email', 'nao-existe.' + stamp + '@example.com');
    await page.fill('#reset-password', 'senha-reset-123');
    await page.getByRole('button', { name: 'Redefinir senha' }).click();
    const resetError = await page.locator('p.error[role=alert]').first().innerText({ timeout: 15000 });
    check('Redefinir senha de conta inexistente mostra erro', resetError.includes('não encontrada'), 'erro="' + resetError + '"');

    const loginWith = async (password) => targetPage.evaluate(async ([email, pass]) => {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass }),
      });
      return response.status;
    }, [targetEmail, password]);
    const oldTargetLogin = await loginWith('senha-alvo-123');
    const newTargetLogin = await loginWith(newTargetPassword);
    check('Senha antiga da conta alvo não funciona', oldTargetLogin === 401, 'HTTP ' + oldTargetLogin);
    check('Senha redefinida funciona', newTargetLogin === 200, 'HTTP ' + newTargetLogin);
  } finally {
    await targetContext.close();
  }

  // Fluxo 4: auditoria do painel (ação, período e exportação CSV).
  await page.locator('.audit-block .audit-list li').first().waitFor({ timeout: 15000 });
  const actionChips = page.locator('.audit-block .admin-filters .chip');
  const chipCount = await actionChips.count();
  check('Chips de ação da auditoria visíveis', chipCount > 1, 'chips=' + chipCount);

  const firstActionChip = actionChips.nth(1);
  const actionLabel = (await firstActionChip.innerText()).replace(/\s*\(\d+\)$/, '');
  await firstActionChip.click();
  await sleep(700);
  const actionEntries = await page.locator('.audit-block .audit-list li').allInnerTexts();
  check(
    'Filtro por ação na auditoria',
    actionEntries.length > 0 && actionEntries.every((text) => text.startsWith(actionLabel)),
    'ação=' + actionLabel + ', entradas=' + actionEntries.length,
  );

  // Carregar mais: a página da auditoria tem 20 entradas; o botão traz o restante.
  const moreButton = page.locator('.audit-block .account-more button');
  await moreButton.waitFor({ timeout: 15000 });
  const beforeMore = await page.locator('.audit-block .audit-list li').count();
  await moreButton.click();
  await page.waitForFunction(
    (loaded) => document.querySelectorAll('.audit-block .audit-list li').length > loaded,
    beforeMore,
    { timeout: 15000 },
  );
  const afterMore = await page.locator('.audit-block .audit-list li').count();
  check('Carregar mais da auditoria', afterMore > beforeMore, beforeMore + ' -> ' + afterMore);

  const auditDates = page.locator('.audit-block .period-filter input[type=date]');
  await auditDates.nth(0).fill('2020-01-01');
  await auditDates.nth(1).fill('2020-01-02');
  const emptied = await page.waitForFunction(
    () => document.querySelectorAll('.audit-block .audit-list li').length === 0,
    undefined,
    { timeout: 15000 },
  ).then(() => true).catch(() => false);
  check('Período sem ações esvazia a auditoria', emptied, 'entradas=' + (await page.locator('.audit-block .audit-list li').count()));

  // CSV com período ativo: a URL carrega from/to e o conteúdo fica vazio.
  const [periodAuditDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.audit-block a.link-button', { hasText: 'Exportar CSV' }).click(),
  ]);
  const periodAuditLines = (await readFile(await periodAuditDownload.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n');
  check(
    'CSV da auditoria com período ativo',
    periodAuditDownload.url().includes('format=csv') &&
      periodAuditDownload.url().includes('from=2020-01-01') &&
      periodAuditDownload.url().includes('to=2020-01-02') &&
      periodAuditLines.length === 1 &&
      periodAuditLines[0] === 'data;acao;autor;conta;email',
    'url=' + periodAuditDownload.url().replace(BASE, '') + ', linhas=' + (periodAuditLines.length - 1),
  );

  await page.getByRole('button', { name: 'Limpar período' }).click();
  const restored = await page.waitForFunction(
    () => document.querySelectorAll('.audit-block .audit-list li').length > 0,
    undefined,
    { timeout: 15000 },
  ).then(() => true).catch(() => false);
  check('Limpar período restaura a auditoria', restored, 'entradas=' + (await page.locator('.audit-block .audit-list li').count()));

  // Período com entradas: só o dia de hoje, na lista e no CSV.
  const todaySp = await page.evaluate(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()));
  const auditDatesToday = page.locator('.audit-block .period-filter input[type=date]');
  await auditDatesToday.nth(0).fill(todaySp);
  await auditDatesToday.nth(1).fill(todaySp);
  await sleep(900);
  const todayEntries = await page.locator('.audit-block .audit-list li').allInnerTexts();
  const dayLabel = todaySp.split('-').reverse().join('/');
  check(
    'Período de hoje filtra a auditoria',
    todayEntries.length > 0 && todayEntries.every((text) => text.includes(dayLabel)),
    'entradas=' + todayEntries.length + ', dia=' + dayLabel,
  );

  const [todayDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.audit-block a.link-button', { hasText: 'Exportar CSV' }).click(),
  ]);
  const todayCsvDates = (await readFile(await todayDownload.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n').slice(1).map((line) => line.split(';')[0]);
  const spDayOf = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
  check(
    'CSV do período de hoje contém só ações do dia',
    todayCsvDates.length > 0 && todayCsvDates.every((iso) => spDayOf(iso) === todaySp),
    'linhas=' + todayCsvDates.length,
  );
  await page.getByRole('button', { name: 'Limpar período' }).click();

  const [auditDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.audit-block a.link-button', { hasText: 'Exportar CSV' }).click(),
  ]);
  const auditCsvLines = (await readFile(await auditDownload.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n');
  const auditCsvActions = auditCsvLines.slice(1).map((line) => line.split(';')[1]);
  check(
    'Link de exportação CSV responde com os filtros',
    auditDownload.url().includes('format=csv') && auditDownload.url().includes('action=') &&
      auditCsvLines[0] === 'data;acao;autor;conta;email' &&
      auditCsvActions.length > 0 && auditCsvActions.every((action) => action === actionLabel),
    'url=' + auditDownload.url().replace(BASE, '') + ', linhas=' + auditCsvActions.length,
  );

  await page.locator('.audit-block .admin-filters .chip').first().click();

  // Fluxo 5: Bilheteria (confirmar pagamento com meia-entrada e check-in).
  const bilheteria = await pickScreening(2);
  const second = bilheteria
    ? await page.evaluate(async ({ screeningId, seats, hasHalf }) => {
        const chosen = hasHalf
          ? [{ seat: seats[0], type: 'full', halfConfirmed: false }, { seat: seats[1], type: 'half', halfConfirmed: true }]
          : [{ seat: seats[0], type: 'full', halfConfirmed: false }, { seat: seats[1], type: 'full', halfConfirmed: false }];
        const response = await fetch('/api/pedidos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
          body: JSON.stringify({
            screeningId,
            seats: chosen,
            buyer: { name: 'Conta UI', phone: '14999999999' },
            dataNoticeAccepted: true,
          }),
        });
        const order = await response.json();
        return { status: response.status, id: order.id, totalCents: order.totalCents, hasHalf, error: order.error };
      }, { screeningId: bilheteria.screeningId, seats: bilheteria.seats, hasHalf: bilheteria.halfRemaining >= 1 })
    : { error: 'nenhuma sessão com 2 assentos livres' };
  check('Segunda pré-reserva criada' + (second.hasHalf ? ' (inteira + meia)' : ' (duas inteiras)'), second.status === 201 && !!second.id, JSON.stringify(second));

  // Busca por telefone do comprador (ramo ILIKE do telefone).
  const phoneResponse = page.waitForResponse(
    (item) => item.url().includes('/api/admin/pedidos?') && item.url().includes('q=14999999999'),
  );
  await page.fill('#order-search', '14999999999');
  await phoneResponse;
  await sleep(300);
  const phoneCards = await page.locator('#admin-orders .admin-order').allInnerTexts();
  check(
    'Busca de pedidos por telefone',
    phoneCards.length > 0 && phoneCards.every((text) => text.includes('14999999999')),
    'linhas=' + phoneCards.length,
  );
  await page.fill('#order-search', '');

  // Cancelar uma pré-reserva pela Bilheteria (admin): status cancelado e assento liberado.
  const cancelScreening = await pickScreening(1);
  const toCancel = cancelScreening
    ? await page.evaluate(async ({ screeningId, seat }) => {
        const response = await fetch('/api/pedidos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
          body: JSON.stringify({
            screeningId,
            seats: [{ seat, type: 'full', halfConfirmed: false }],
            buyer: { name: 'Conta UI', phone: '14999999999' },
            dataNoticeAccepted: true,
          }),
        });
        const order = await response.json();
        return { status: response.status, id: order.id, screeningId, seat };
      }, { screeningId: cancelScreening.screeningId, seat: cancelScreening.seats[0] })
    : { status: 0 };
  check('Pré-reserva para cancelar criada', toCancel.status === 201 && !!toCancel.id, JSON.stringify(toCancel.id ?? toCancel));

  if (toCancel.status === 201) {
    await page.fill('#order-search', toCancel.id);
    const cancelCard = page.locator('#admin-orders .admin-order', { hasText: toCancel.id });
    await cancelCard.waitFor({ timeout: 15000 });
    await cancelCard.getByRole('button', { name: 'Cancelar e liberar assentos' }).click();
    await cancelCard.waitFor({ state: 'detached', timeout: 15000 }).catch(() => undefined);
    const stillListed = await page.locator('#admin-orders .admin-order', { hasText: toCancel.id }).count();
    const orderAfter = await (await fetch(BASE + '/api/pedidos/' + toCancel.id)).json();
    const mapAfter = await (await fetch(BASE + '/api/sessoes/' + encodeURIComponent(toCancel.screeningId) + '/assentos')).json();
    const seatAfter = (mapAfter.seats ?? []).find((item) => item.seat === toCancel.seat);
    check(
      'Cancelar pré-reserva pela Bilheteria',
      stillListed === 0 && orderAfter.status === 'cancelled' && seatAfter?.available === true,
      'status=' + orderAfter.status + ', ' + toCancel.seat + ' livre=' + seatAfter?.available,
    );
    await page.fill('#order-search', '');
  }

  if (second.status === 201) {
    await page.goto(BASE + '/admin', { waitUntil: 'load' });
    await page.locator('#admin-orders').waitFor({ timeout: 20000 });
    await sleep(800);
    const kpi = (index) => page.locator('.admin-kpis .kpi strong').nth(index).innerText();
    const paidBefore = Number((await kpi(2)).replace(/\D/g, ''));

    await page.fill('#order-search', second.id);
    const orderCard = page.locator('#admin-orders .admin-order', { hasText: second.id });
    await orderCard.waitFor({ timeout: 15000 });
    if (second.hasHalf) await orderCard.getByRole('checkbox').check();
    await orderCard.getByRole('button', { name: 'Confirmar pagamento presencial' }).click();
    await orderCard.getByText('PAGO', { exact: true }).waitFor({ timeout: 15000 });
    await sleep(800);
    const paidAfter = Number((await kpi(2)).replace(/\D/g, ''));
    check('Confirmar pagamento atualiza o pedido e o Resumo', paidAfter === paidBefore + 1, 'pagos ' + paidBefore + ' -> ' + paidAfter);

    await orderCard.getByRole('button', { name: /Retirar ingresso/ }).click();
    await orderCard.getByText(/Ingresso retirado em/).waitFor({ timeout: 15000 });
    check('Check-in pela Bilheteria', true, 'ingresso retirado');

    // Filtros da Bilheteria: sessão, período e ordenação (todos no servidor).
    const ordersSection = page.locator('#admin-orders');
    await page.fill('#order-search', '');
    await sleep(700);

    await page.selectOption('#order-screening', bilheteria.screeningId);
    await sleep(900);
    const screeningTexts = await ordersSection.locator('.admin-order').allInnerTexts();
    check(
      'Filtro por sessão na Bilheteria',
      screeningTexts.length > 0 && screeningTexts.every((text) => text.includes(bilheteria.title)),
      'linhas=' + screeningTexts.length + ', sessão=' + bilheteria.title,
    );
    await page.selectOption('#order-screening', 'all');
    await sleep(700);

    const orderDates = ordersSection.locator('.period-filter input[type=date]');
    await orderDates.nth(0).fill('2020-01-01');
    await orderDates.nth(1).fill('2020-01-02');
    await sleep(900);
    const emptyPeriodRows = await ordersSection.locator('.admin-order').count();
    check('Período vazio na Bilheteria', emptyPeriodRows === 0, 'linhas=' + emptyPeriodRows);
    await ordersSection.locator('.period-filter button.link-button').click();
    await page.waitForFunction(
      () => document.querySelectorAll('#admin-orders .admin-order').length > 0,
      undefined,
      { timeout: 15000 },
    );
    const clearedDates = await ordersSection
      .locator('.period-filter input[type=date]')
      .evaluateAll((inputs) => inputs.map((input) => input.value));
    check(
      'Limpar período restaura a Bilheteria',
      clearedDates.every((value) => value === ''),
      'datas=' + JSON.stringify(clearedDates),
    );

    // CSV da Bilheteria com filtro por sessão ativo.
    await page.selectOption('#order-screening', bilheteria.screeningId);
    await sleep(900);
    const [screeningDownload] = await Promise.all([page.waitForEvent('download'), page.locator('#order-csv').click()]);
    const screeningCsvLines = (await readFile(await screeningDownload.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n');
    const expectedStart = await page.evaluate(async (screeningId) => {
      const data = await (await fetch('/api/admin/pedidos?limite=1')).json();
      return data.screenings?.find((item) => item.id === screeningId)?.startsAt ?? null;
    }, bilheteria.screeningId);
    const screeningDates = screeningCsvLines.slice(1).map((line) => line.split(';')[3]);
    check(
      'CSV da Bilheteria respeita a sessão',
      screeningDownload.url().includes('screeningId=' + encodeURIComponent(bilheteria.screeningId)) &&
        screeningDates.length > 0 && screeningDates.every((date) => date === expectedStart),
      'url=' + screeningDownload.url().replace(BASE, '') + ', linhas=' + screeningDates.length,
    );
    await page.selectOption('#order-screening', 'all');

    // Busca com "%" é literal (LIKE escapado): não pode trazer todos os pedidos.
    const wildcardResponse = page.waitForResponse(
      (item) => item.url().includes('/api/admin/pedidos?') && item.url().includes('q=%25'),
    );
    await page.fill('#order-search', '%');
    await wildcardResponse;
    await sleep(300);
    const wildcardRows = await ordersSection.locator('.admin-order').count();
    check('Busca com "%" não vira curinga', wildcardRows === 0, 'linhas=' + wildcardRows);
    await page.fill('#order-search', '');
    await page.waitForFunction(
      () => document.querySelectorAll('#admin-orders .admin-order').length > 0,
      undefined,
      { timeout: 15000 },
    );

    // CSV da Bilheteria com período ativo.
    await ordersSection.locator('.period-filter input[type=date]').nth(0).fill('2026-12-01');
    await ordersSection.locator('.period-filter input[type=date]').nth(1).fill('2027-12-31');
    await sleep(900);
    const [periodDownload] = await Promise.all([page.waitForEvent('download'), page.locator('#order-csv').click()]);
    const periodCsvLines = (await readFile(await periodDownload.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n');
    const periodDates = periodCsvLines.slice(1).map((line) => line.split(';')[3].slice(0, 10));
    check(
      'CSV da Bilheteria respeita o período',
      periodDownload.url().includes('from=2026-12-01') && periodDownload.url().includes('to=2027-12-31') &&
        periodDates.length > 0 && periodDates.every((date) => date >= '2026-12-01' && date <= '2027-12-31'),
      'url=' + periodDownload.url().replace(BASE, '') + ', linhas=' + periodDates.length,
    );
    await ordersSection.locator('.period-filter button.link-button').click();

    await page.selectOption('#order-sort', 'value-asc');
    await sleep(900);
    const totals = await ordersSection.locator('.admin-order').evaluateAll((cards) => cards.map((card) => {
      const match = card.innerText.match(/Total: R\$\s*([\d.,]+)/);
      return match ? Number(match[1].replace(/\./g, '').replace(',', '.')) : NaN;
    }));
    check(
      'Ordenação por valor na Bilheteria',
      totals.length > 1 && totals.every((value, index) => index === 0 || totals[index - 1] <= value),
      'totais=' + totals.slice(0, 6).join(','),
    );

    await page.selectOption('#order-screening', bilheteria.screeningId);
    await ordersSection.getByRole('button', { name: /^Pagos/ }).click();
    await sleep(900);
    const combinedPills = await ordersSection.locator('.admin-order .pill').allInnerTexts();
    check(
      'Filtros combinados na Bilheteria',
      combinedPills.length > 0 && combinedPills.every((text) => text === 'PAGO' || text === 'RETIRADO'),
      'linhas=' + combinedPills.length,
    );
    await ordersSection.getByRole('button', { name: /^Todos/ }).click();
    await page.selectOption('#order-screening', 'all');
    await page.selectOption('#order-sort', 'recent');
    await sleep(700);

    // Chips de status da Bilheteria.
    await ordersSection.getByRole('button', { name: /^Pagos/ }).click();
    await sleep(900);
    const paidPills = await ordersSection.locator('.admin-order .pill').allInnerTexts();
    check(
      'Chip Pagos mostra só pedidos pagos',
      paidPills.length > 0 && paidPills.every((text) => text === 'PAGO' || text === 'RETIRADO'),
      'selos=' + [...new Set(paidPills)].join(',') + ', linhas=' + paidPills.length,
    );

    // Exportar CSV da Bilheteria respeita o filtro de status ativo.
    const [ordersDownload] = await Promise.all([page.waitForEvent('download'), page.locator('#order-csv').click()]);
    const ordersCsvLines = (await readFile(await ordersDownload.path(), 'utf8')).replace(/^\uFEFF/, '').split('\r\n');
    const ordersCsvStatuses = ordersCsvLines.slice(1).map((line) => line.split(';')[1]);
    check(
      'Exportar CSV da Bilheteria respeita o filtro',
      ordersDownload.url().includes('format=csv') && ordersDownload.url().includes('status=paid') &&
        ordersCsvStatuses.length > 0 && ordersCsvStatuses.every((status) => status === 'paid'),
      'url=' + ordersDownload.url().replace(BASE, '') + ', linhas=' + ordersCsvStatuses.length,
    );
    // Pré-reserva real em espera para o chip Aguardando ter linha.
    await clearRateLimits();
    const heldScreening = await pickScreening(1);
    const heldOrder = heldScreening
      ? await page.evaluate(async ({ screeningId, seat }) => {
          const response = await fetch('/api/pedidos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
            body: JSON.stringify({
              screeningId,
              seats: [{ seat, type: 'full', halfConfirmed: false }],
              buyer: { name: 'Conta UI', phone: '14999999999' },
              dataNoticeAccepted: true,
            }),
          });
          const order = await response.json();
          return { status: response.status, id: order.id };
        }, { screeningId: heldScreening.screeningId, seat: heldScreening.seats[0] })
      : { status: 0 };
    check('Pré-reserva em espera criada', heldOrder.status === 201, JSON.stringify(heldOrder));

  // Ordenação por status: pré-reservas primeiro.
  const statusSort = page.waitForResponse((item) => item.url().includes('/api/admin/pedidos?') && item.url().includes('sort=status'));
  await page.selectOption('#order-sort', 'status');
  await statusSort;
  await sleep(400);
  const sortRows = await ordersSection.locator('.admin-order').count();
  const sortSelect = await page.locator('#order-sort').inputValue();
  check(
    'Ordenação por status recarrega a Bilheteria',
    sortRows > 0 && sortSelect === 'status',
    'linhas=' + sortRows + ', select=' + sortSelect,
  );

    const heldResponse = page.waitForResponse(
      (item) => item.url().includes('/api/admin/pedidos?') && item.url().includes('status=held'),
    );
    await ordersSection.getByRole('button', { name: /^Aguardando/ }).click();
    await heldResponse;
    await sleep(400);
    const heldPills = await ordersSection.locator('.admin-order .pill').allInnerTexts();
    check(
      'Chip Aguardando mostra só pré-reservas',
      heldPills.length > 0 && heldPills.every((text) => text === 'AGUARDANDO'),
      'selos=' + [...new Set(heldPills)].join(',') + ', linhas=' + heldPills.length,
    );
    await page.selectOption('#order-sort', 'recent');

    // Comprovante de uma pré-reserva ainda ativa (held).
    if (heldOrder.id) {
      await page.fill('#order-search', heldOrder.id);
      const heldCard = page.locator('#admin-orders .admin-order', { hasText: heldOrder.id });
      await heldCard.waitFor({ timeout: 15000 });
      await heldCard.getByRole('link', { name: 'Abrir comprovante' }).click();
      await page.waitForURL('**/reserva/' + heldOrder.id, { timeout: 15000 });
      await page.getByText('Pré-reserva criada').first().waitFor({ timeout: 15000 });
      check('Comprovante de pré-reserva ativa', true, page.url());
      await page.goto(BASE + '/admin', { waitUntil: 'load' });
      await page.locator('#admin-orders').waitFor({ timeout: 20000 });
    }
    if (heldOrder.id) {
      await fetch(BASE + '/api/admin/pedidos/' + heldOrder.id, {
        method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel', verifiedHalfSeats: [] }),
      }).catch(() => null);
    }
    await ordersSection.getByRole('button', { name: /^Todos/ }).click();
    await sleep(700);

    // Carregar mais: a lista de pedidos cresce além da primeira página.
    const ordersMore = ordersSection.locator('.account-more button');
    await ordersMore.waitFor({ timeout: 15000 });
    const ordersBeforeMore = await ordersSection.locator('.admin-order').count();
    await ordersMore.click();
    await page.waitForFunction(
      (loaded) => document.querySelectorAll('#admin-orders .admin-order').length > loaded,
      ordersBeforeMore,
      { timeout: 15000 },
    );
    const ordersAfterMore = await ordersSection.locator('.admin-order').count();
    check('Carregar mais da Bilheteria', ordersAfterMore > ordersBeforeMore, ordersBeforeMore + ' -> ' + ordersAfterMore);

    // Comprovante do pedido já pago (e retirado) na Bilheteria, pelo link do cartão.
    await page.fill('#order-search', second.id);
    await page.locator('#admin-orders .admin-order', { hasText: second.id }).waitFor({ timeout: 15000 });
    await page.locator('#admin-orders .admin-order', { hasText: second.id })
      .getByRole('link', { name: 'Abrir comprovante' }).click();
    await page.waitForURL('**/reserva/' + second.id, { timeout: 15000 });
    await page.getByText('Pagamento confirmado na bilheteria').waitFor({ timeout: 15000 });
    const receiptPill = await page.locator('.panel .pill').first().innerText();
    check('Comprovante mostra pedido pago', receiptPill === 'PAGO NA BILHETERIA', 'selo=' + receiptPill);
  }

  // Fluxo 6: painel da conta (editar perfil e trocar senha).
  // Os fluxos anteriores já consumiram tentativas de login; zera a janela antes.
  await clearRateLimits();
  await page.goto(BASE + '/conta', { waitUntil: 'load' });
  await page.locator('.panel h2').first().waitFor({ timeout: 15000 });

  await page.locator('details', { hasText: 'Editar perfil' }).locator('summary').click();
  await page.fill('#profile-name', 'Conta UI Editada');
  await page.fill('#profile-phone', '14977776666');
  await page.getByRole('button', { name: 'Salvar perfil' }).click();
  await page.getByText('Perfil atualizado.').waitFor({ timeout: 15000 });
  const profileHeader = await page.locator('.panel h2').first().innerText();
  const profileLine = await page.locator('.panel > p.muted').first().innerText();
  check(
    'Edição de perfil reflete na tela',
    profileHeader === 'Conta UI Editada' && profileLine.includes('14977776666'),
    'título=' + profileHeader + ', linha=' + profileLine,
  );

  // Sessões: um segundo login cria outra sessão, que pode ser encerrada pela lista.
  await page.evaluate(async ([email, password]) => {
    await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return true;
  }, [accountEmail, accountPassword]);
  await page.reload({ waitUntil: 'load' });
  await page.locator('.sessions-block').waitFor({ timeout: 15000 });
  await page.locator('.session-list li', { hasText: 'Outro aparelho' }).waitFor({ timeout: 15000 });
  const sessionRowsBefore = await page.locator('.session-list li').count();
  await page.locator('.session-list li', { hasText: 'Outro aparelho' }).getByRole('button', { name: 'Encerrar esta sessão' }).click();
  await page.getByText('Sessão encerrada.').waitFor({ timeout: 15000 });
  // A mensagem aparece antes da lista recarregar: espera a sessão encerrada sair.
  const sessionGone = await page.waitForFunction(
    () => document.querySelectorAll('.session-list li').length === 1,
    undefined,
    { timeout: 15000 },
  ).then(() => true).catch(() => false);
  const sessionRowsAfter = await page.locator('.session-list li').count();
  check(
    'Encerrar uma sessão específica pela tela',
    sessionRowsBefore === 2 && sessionGone && sessionRowsAfter === 1,
    sessionRowsBefore + ' -> ' + sessionRowsAfter,
  );

  // Encerrar as outras sessões de uma vez.
  await page.evaluate(async ([email, password]) => {
    await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return true;
  }, [accountEmail, accountPassword]);
  await page.reload({ waitUntil: 'load' });
  await page.locator('.session-list li', { hasText: 'Outro aparelho' }).waitFor({ timeout: 15000 });
  await page.getByRole('button', { name: 'Encerrar as outras sessões' }).click();
  await page.getByText('encerrada(s).').waitFor({ timeout: 15000 });
  const bulkGone = await page.waitForFunction(
    () => document.querySelectorAll('.session-list li').length === 1,
    undefined,
    { timeout: 15000 },
  ).then(() => true).catch(() => false);
  check('Encerrar as outras sessões pela tela', bulkGone, 'sessões restantes=' + (await page.locator('.session-list li').count()));

  // Download dos dados da conta em JSON (mesmo conteúdo da exportação LGPD).
  await page.locator('details', { hasText: 'Baixar ou excluir meus dados' }).locator('summary').click();
  const [dataDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Baixar meus dados (JSON)' }).click(),
  ]);
  const dataJson = JSON.parse(await readFile(await dataDownload.path(), 'utf8'));
  check(
    'Download dos meus dados em JSON',
    dataDownload.url().includes('/api/auth/dados') && dataJson?.user?.email === accountEmail &&
      Array.isArray(dataJson?.orders) && Array.isArray(dataJson?.sessions),
    'url=' + dataDownload.url().replace(BASE, '') + ', pedidos=' + (dataJson?.orders?.length ?? '-') +
      ', sessões=' + (dataJson?.sessions?.length ?? '-'),
  );

  await page.locator('details', { hasText: 'Trocar senha' }).locator('summary').click();

  // Confirmação divergente é recusada antes de chamar o servidor.
  await page.fill('#current-password', accountPassword);
  await page.fill('#new-password', 'senha-diferente-123');
  await page.fill('#confirm-password', 'outra-confirmacao-456');
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  const confirmError = await page.locator('details', { hasText: 'Trocar senha' }).locator('p.error').innerText({ timeout: 10000 });
  check('Confirmação de senha divergente mostra erro', confirmError.includes('confere'), 'erro="' + confirmError + '"');

  const newPassword = 'senha-ui-nova-456';
  await page.fill('#current-password', accountPassword);
  await page.fill('#new-password', newPassword);
  await page.fill('#confirm-password', newPassword);
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await page.getByText('Senha alterada.').waitFor({ timeout: 15000 });

  const loginWith = async (password) => page.evaluate(async ([email, pass]) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass }),
    });
    return response.status;
  }, [accountEmail, password]);
  const oldLogin = await loginWith(accountPassword);
  const newLogin = await loginWith(newPassword);
  check('Senha antiga deixa de funcionar', oldLogin === 401, 'login antigo HTTP ' + oldLogin);
  check('Senha nova funciona', newLogin === 200, 'login novo HTTP ' + newLogin);
  accountPassword = newPassword;

  // Sair do painel volta à tela de login (contexto separado para não encerrar a sessão do teste).
  const logoutContext = await browser.newContext();
  try {
    const logoutPage = await logoutContext.newPage();
    await logoutPage.goto(BASE + '/entrar', { waitUntil: 'load' });
    await logoutPage.fill('#account-email', accountEmail);
    await logoutPage.fill('#account-password', accountPassword);
    await logoutPage.locator('form.auth-panel button[type=submit]').click();
    await logoutPage.waitForURL('**/conta', { timeout: 15000 });
    await logoutPage.goto(BASE + '/admin', { waitUntil: 'load' });
    await logoutPage.locator('#admin-contas').waitFor({ timeout: 20000 });
    await logoutPage.getByRole('button', { name: 'Sair' }).click();
    await logoutPage.locator('#account-login-email').waitFor({ timeout: 15000 });
    check('Sair do painel volta à tela de login', true, 'formulário de login exibido');

    await logoutPage.goto(BASE + '/conta', { waitUntil: 'load' });
    await logoutPage.getByText('Você não está logado.').waitFor({ timeout: 15000 });
    const loggedOutCta = await logoutPage.getByRole('link', { name: 'Entrar ou criar conta' }).count();
    check('Conta deslogada mostra convite para entrar', loggedOutCta === 1, 'CTA presente=' + (loggedOutCta === 1));
  await logoutPage.getByRole('link', { name: 'Entrar', exact: true }).click();
  await logoutPage.waitForURL('**/entrar', { timeout: 15000 });
  check('Cabeçalho deslogado leva ao login', true, logoutPage.url());
  } finally {
    await logoutContext.close();
  }

  // Fluxo 7: assentos e tipos de ingresso (sessão dedicada, com cota de meia inteira).
  const uiScreening = await (async () => {
    const base = Date.now() + 45 * 24 * 60 * 60 * 1000;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const startsAt = new Date(base + attempt * 7 * 60 * 1000).toISOString();
      const response = await fetch(BASE + '/api/admin/sessoes', {
        method: 'POST',
        headers: admin,
        body: JSON.stringify({
          title: 'Sessão UI ' + stamp,
          startsAt,
          seats: ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4'],
        }),
      });
      if (response.status === 201) return response.json();
      if (response.status !== 409) return { error: await response.json().catch(() => ({})) };
    }
    return { error: 'conflito de horário' };
  })();
  uiScreeningId = uiScreening?.id ?? '';
  check('Sessão de teste criada para assentos', !!uiScreeningId, JSON.stringify(uiScreening?.error ?? uiScreeningId));

  if (uiScreeningId) {
    const opened = await fetch(BASE + '/api/admin/sessoes/' + uiScreeningId, {
      method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: true }),
    });
    check('Vendas abertas para a sessão de teste', opened.ok, 'HTTP ' + opened.status);

    await page.goto(BASE + '/sessao/' + encodeURIComponent(uiScreeningId) + '/assentos', { waitUntil: 'load' });
    await page.getByRole('group', { name: 'Mapa de assentos' }).waitFor({ timeout: 15000 });

    // Link "Voltar" do mapa retorna à programação.
    await page.locator('a.back').click();
    await page.waitForURL(BASE + '/', { timeout: 15000 });
    check('Voltar do mapa leva à programação', true, page.url());
    await page.goto(BASE + '/sessao/' + encodeURIComponent(uiScreeningId) + '/assentos', { waitUntil: 'load' });
    await page.getByRole('group', { name: 'Mapa de assentos' }).waitFor({ timeout: 15000 });

    const continueWithoutSeat = await page.getByRole('button', { name: /Continuar/ }).isDisabled();
    check('Continuar desabilitado sem assento', continueWithoutSeat, 'botão desabilitado sem seleção');
    const freeSeats = page.locator('.seat:not(.taken)');
    // Teclado no mapa: Enter marca e desmarca o assento focado.
    await freeSeats.first().focus();
    await page.keyboard.press('Enter');
    const afterKeyboardSelect = await page.locator('.seat.selected').count();
    await page.keyboard.press('Enter');
    const afterKeyboardDeselect = await page.locator('.seat.selected').count();
    check(
      'Teclado marca e desmarca assento',
      afterKeyboardSelect === 1 && afterKeyboardDeselect === 0,
      'enter=' + afterKeyboardSelect + ', enter de novo=' + afterKeyboardDeselect,
    );

    // Limite de 10 assentos por reserva: o 11º clique não seleciona.
    for (let i = 0; i < 10; i += 1) await freeSeats.nth(i).click();
    const limitNotice = await page.locator('.seat-summary small').innerText();
    await freeSeats.nth(10).click();
    await sleep(200);
    const afterEleventh = await page.locator('.seat.selected').count();
    check(
      'Limite de 10 assentos por reserva',
      limitNotice.includes('Limite de 10 assentos por reserva atingido.') && afterEleventh === 10,
      'aviso="' + limitNotice + '", selecionados após o 11º clique=' + afterEleventh,
    );
    for (let i = 0; i < 10; i += 1) await page.locator('.seat.selected').first().click();

    await freeSeats.nth(0).click();
    const afterOne = await page.locator('.selected-seats').innerText();
    await freeSeats.nth(1).click();
    const afterTwo = await page.locator('.selected-seats').innerText();
    const selectedCount = await page.locator('.seat.selected').count();
    check(
      'Selecionar assentos no mapa',
      selectedCount === 2 && afterTwo !== afterOne && afterTwo.includes(','),
      'selecionados=' + afterTwo,
    );
    const counter = await page.locator('.seat-summary small').innerText();
    check('Resumo mostra 2 de 10 assentos', counter.startsWith('2 de 10'), counter);
    await page.locator('.seat.selected').first().click();
    const afterDeselect = await page.locator('.seat.selected').count();
    const counterAfterDeselect = await page.locator('.seat-summary small').innerText();
    check(
      'Desmarcar assento atualiza o resumo',
      afterDeselect === 1 && counterAfterDeselect.startsWith('1 de 10'),
      'selecionados=' + afterDeselect + ', ' + counterAfterDeselect,
    );
    await page.locator('.seat.selected').first().click();
    const afterAllDeselect = await page.locator('.seat.selected').count();
    const counterZero = await page.locator('.seat-summary small').innerText();
    const continueDisabledAgain = await page.getByRole('button', { name: /Continuar/ }).isDisabled();
    check(
      'Remover o último assento desabilita o Continuar',
      afterAllDeselect === 0 && counterZero.startsWith('0 de 10') && continueDisabledAgain,
      'selecionados=' + afterAllDeselect + ', ' + counterZero + ', continuar desabilitado=' + continueDisabledAgain,
    );
    await page.locator('.seat:not(.taken)').nth(0).click();
    await page.locator('.seat:not(.taken)').nth(1).click();

    await page.getByRole('button', { name: /Continuar com 2 assentos/ }).click();
    await page.waitForURL(/\/ingressos\?assentos=/, { timeout: 15000 });
    await page.locator('.ticket-card').first().waitFor({ timeout: 15000 });
    const ticketCards = await page.locator('.ticket-card').count();
    check('Avança para os tipos de ingresso', ticketCards === 2, 'URL=' + page.url() + ', cartões=' + ticketCards);

    // Meia-entrada: escolhe, abre/fecha as condições e confirma a elegibilidade.
    const firstCard = page.locator('.ticket-card').first();
    const totalBefore = await page.locator('.summary .price-line').innerText();
    await firstCard.getByRole('button', { name: /^Meia/ }).click();
    const totalAfter = await page.locator('.summary .price-line').innerText();
    check('Escolher meia-entrada atualiza o total', totalBefore !== totalAfter, totalBefore + ' -> ' + totalAfter);

    await firstCard.getByRole('button', { name: 'Consultar condições da meia-entrada' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor({ timeout: 10000 });
    const dialogText = await dialog.innerText();
    check(
      'Modal de meia-entrada abre com as regras',
      dialogText.includes('Quem pode ter direito') && dialogText.includes('Estudantes'),
      'texto com ' + dialogText.length + ' caracteres',
    );
    const initialFocus = await page.evaluate(() => document.activeElement?.textContent ?? null);
    check('Modal abre com o foco no Fechar', initialFocus === 'Fechar', 'foco=' + JSON.stringify(initialFocus));
    await dialog.getByRole('button', { name: 'Fechar' }).click();
    await dialog.waitFor({ state: 'detached', timeout: 10000 });
    check('Modal de meia-entrada fecha', (await page.getByRole('dialog').count()) === 0, 'modal fechado');

    await firstCard.getByRole('checkbox').check();

    // Voltar para inteira esconde a comprovação e restaura o total.
    await firstCard.getByRole('button', { name: /^Inteira/ }).click();
    const proofGone = (await firstCard.getByRole('checkbox').count()) === 0;
    const totalBack = await page.locator('.summary .price-line').innerText();
    check('Voltar para inteira limpa a comprovação', proofGone && totalBack.includes('80,00'), 'total=' + totalBack);

    // Reconfirma a meia para seguir ao checkout.
    await firstCard.getByRole('button', { name: /^Meia/ }).click();
    await firstCard.getByRole('checkbox').check();

    const secondCard = page.locator('.ticket-card').nth(1);
    await secondCard.getByRole('button', { name: /^Meia/ }).click();
    await secondCard.getByRole('checkbox').check();
    const totalTwoHalves = await page.locator('.summary .price-line').innerText();
    check('Duas meias atualizam o total', totalTwoHalves.includes('40,00'), 'total=' + totalTwoHalves);
    await secondCard.getByRole('button', { name: /^Inteira/ }).click();
    check('Confirmação de elegibilidade marcada', await firstCard.getByRole('checkbox').isChecked(), 'checkbox marcado');

    // Teclado: Escape fecha e devolve o foco ao botão que abriu o modal.
    const modalTrigger = firstCard.getByRole('button', { name: 'Consultar condições da meia-entrada' });
    const modal = page.getByRole('dialog');
    await modalTrigger.click();
    await modal.waitFor({ timeout: 10000 });
    await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'detached', timeout: 10000 });
    const focusAfterEscape = await page.evaluate(() => document.activeElement?.textContent ?? null);
    check(
      'Modal fecha com Escape e devolve o foco',
      focusAfterEscape === 'Consultar condições da meia-entrada',
      'foco=' + JSON.stringify(focusAfterEscape),
    );

    // Tab preso no diálogo (focus trap).
    await modalTrigger.click();
    await modal.waitFor({ timeout: 10000 });
    let escapedDialog = false;
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'));
      if (!inside) escapedDialog = true;
    }
    check('Tab fica preso no modal', !escapedDialog, 'saiu do modal em alguma tabulação: ' + escapedDialog);
    await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'detached', timeout: 10000 });

    // Continuar leva ao checkout com os itens (meia confirmada) e o total.
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await page.waitForURL(/\/checkout\?itens=/, { timeout: 15000 });
    const parsedItems = JSON.parse(new URL(page.url()).searchParams.get('itens') ?? '[]');
    await page.locator('#name').waitFor({ timeout: 15000 });
    const checkoutCards = await page.locator('.ticket-card').allInnerTexts();
    const checkoutTotal = await page.locator('.summary .price-line').innerText();
    check(
      'Tipos de ingresso avançam para o checkout',
      parsedItems.length === 2 && parsedItems.some((item) => item.type === 'half' && item.halfConfirmed === true) &&
        checkoutCards.length === 2 && checkoutCards.some((text) => text.includes('Meia-entrada')) &&
        checkoutCards.some((text) => text.includes('Inteira')) && checkoutTotal.includes('60,00'),
      'itens=' + JSON.stringify(parsedItems.map((item) => item.type + (item.halfConfirmed ? '+' : ''))) + ', total=' + checkoutTotal,
    );

    // Voltar do checkout retorna aos tipos de ingresso com os mesmos assentos.
    await page.getByRole('link', { name: 'Voltar' }).click();
    await page.waitForURL(/\/ingressos\?assentos=/, { timeout: 15000 });
    const backSeats = decodeURIComponent(new URL(page.url()).searchParams.get('assentos') ?? '');
    const expectedSeats = parsedItems.map((item) => item.seat).sort().join(',');
    check(
      'Voltar do checkout retorna aos tipos de ingresso',
      backSeats.split(',').sort().join(',') === expectedSeats,
      'assentos=' + backSeats,
    );

    // Limite de meias: com 4 meias escolhidas a 5ª fica desabilitada (cota 4 em 12 assentos).
    await page.goto(BASE + '/sessao/' + encodeURIComponent(uiScreeningId) + '/ingressos?assentos=A1,A2,A3,A4,A5', { waitUntil: 'load' });
    await page.locator('.ticket-card').first().waitFor({ timeout: 15000 });
    for (let i = 0; i < 4; i += 1) {
      const card = page.locator('.ticket-card').nth(i);
      await card.getByRole('button', { name: /^Meia/ }).click();
      await card.getByRole('checkbox').check();
    }
    const fifthMeia = await page.locator('.ticket-card').nth(4).getByRole('button', { name: /^Meia/ }).isDisabled();
    const summaryLabel = await page.locator('.summary small').first().innerText();
    check('Limite de meias desabilita a quinta', fifthMeia, 'quinta meia desabilitada=' + fifthMeia + ', ' + summaryLabel);

  await fetch(BASE + '/api/admin/sessoes/' + uiScreeningId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }),
  });
  const closedResponse = await page.goto(BASE + '/sessao/' + encodeURIComponent(uiScreeningId) + '/assentos', { waitUntil: 'load' });
  const closedText = await page.locator('.notfound').innerText().catch(() => '');
  check('Sessão com vendas fechadas mostra 404', closedText.includes('404'), 'HTTP ' + (closedResponse?.status() ?? '-') + ' · ' + closedText.split('\n').filter(Boolean).slice(0, 2).join(' | '));
  }

  // Fluxo 7b: compra completa pela UI, do mapa ao comprovante.
  await clearRateLimits();
  const compra = (await pickScreening(2, { requireHalf: true })) ?? (await pickScreening(2));
  if (compra) {
    const comMeia = compra.halfRemaining >= 1;
    await page.goto(BASE + '/sessao/' + encodeURIComponent(compra.screeningId) + '/assentos', { waitUntil: 'load' });
    await page.getByRole('group', { name: 'Mapa de assentos' }).waitFor({ timeout: 15000 });
    const compraSeats = page.locator('.seat:not(.taken)');
    await compraSeats.nth(0).click();
    await compraSeats.nth(1).click();
    await page.getByRole('button', { name: /Continuar com 2 assentos/ }).click();
    await page.waitForURL(/\/ingressos\?assentos=/, { timeout: 15000 });
    await page.locator('.ticket-card').first().waitFor({ timeout: 15000 });
    if (comMeia) {
      await page.locator('.ticket-card').first().getByRole('button', { name: /^Meia/ }).click();
      await page.locator('.ticket-card').first().getByRole('checkbox').check();
    }
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await page.waitForURL(/\/checkout\?itens=/, { timeout: 15000 });
    await page.locator('#name').waitFor({ timeout: 15000 });
    await page.check('.consent-label input[type=checkbox]');
    await page.getByRole('button', { name: /Reservar por 15 minutos/ }).click();
    await page.waitForURL(/\/reserva\/[0-9a-f-]{36}$/, { timeout: 20000 });
    await page.getByText('Pré-reserva criada').first().waitFor({ timeout: 15000 });
    const receiptText = await page.locator('.panel').first().innerText();
    check(
      'Compra completa pela UI chega ao comprovante',
      receiptText.includes('Inteira') && (!comMeia || receiptText.includes('Meia-entrada')),
      'URL=' + page.url() + ', meia=' + comMeia,
    );
  } else {
    check('Compra completa pela UI chega ao comprovante', false, 'sem sessão com 2 assentos livres');
  }

  // Fluxo 7c: cota de meia esgotada (sessão de 1 assento) desabilita a meia.
  const quotaScreening = await (async () => {
    const base = Date.now() + 48 * 24 * 60 * 60 * 1000;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const response = await fetch(BASE + '/api/admin/sessoes', {
        method: 'POST', headers: admin,
        body: JSON.stringify({ title: 'UI Cota ' + stamp, startsAt: new Date(base + attempt * 7 * 60 * 1000).toISOString(), seats: ['A1'] }),
      });
      if (response.status === 201) return response.json();
      if (response.status !== 409) return null;
    }
    return null;
  })();
  if (quotaScreening?.id) {
    await fetch(BASE + '/api/admin/sessoes/' + quotaScreening.id, { method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: true }) });
    await page.goto(BASE + '/sessao/' + encodeURIComponent(quotaScreening.id) + '/assentos', { waitUntil: 'load' });
    await page.getByRole('group', { name: 'Mapa de assentos' }).waitFor({ timeout: 15000 });
    await page.locator('.seat:not(.taken)').first().click();
    await page.getByRole('button', { name: /Continuar com 1 assento/ }).click();
    await page.waitForURL(/\/ingressos\?assentos=/, { timeout: 15000 });
    await page.locator('.ticket-card').first().waitFor({ timeout: 15000 });
    const meiaDisabled = await page.locator('.ticket-card').first().getByRole('button', { name: /^Meia/ }).isDisabled();
    const quotaNote = await page.getByText('A cota de meia-entrada desta sessão foi atingida.').count();
    check('Cota de meia esgotada desabilita a meia', meiaDisabled && quotaNote === 1, 'meia desabilitada=' + meiaDisabled + ', aviso=' + quotaNote);
    await fetch(BASE + '/api/admin/sessoes/' + quotaScreening.id, { method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }) });
    const removedQuota = await fetch(BASE + '/api/admin/sessoes/' + quotaScreening.id, { method: 'DELETE', headers: admin });
    check('Sessão da cota removida', removedQuota.ok, 'HTTP ' + removedQuota.status);
  }
  // Fluxo 8: Programação do painel (criar, abrir vendas, editar título e excluir sessão).
  await page.goto(BASE + '/admin', { waitUntil: 'load' });
  await page.locator('#admin-screenings').waitFor({ timeout: 20000 });
  await page.locator('#admin-screenings').scrollIntoViewIfNeeded();
  const programTitle = 'UI Programação ' + stamp;
  await page.locator('#nova-sessao summary').click();
  const start = new Date(Date.now() + 46 * 24 * 60 * 60 * 1000);
  const pad = (value) => String(value).padStart(2, '0');
  const minute = (start.getMinutes() + (stamp % 50)) % 60;
  const startValue = start.getFullYear() + '-' + pad(start.getMonth() + 1) + '-' + pad(start.getDate()) + 'T' + pad(start.getHours()) + ':' + pad(minute);

  // Validação do formulário: título curto e data no passado mostram erro.
  await page.fill('#screening-title', 'x');
  await page.fill('#screening-start', startValue);
  await page.fill('#screening-seats', 'A1, A2');
  await page.getByRole('button', { name: 'Cadastrar sessão' }).click();
  const titleError = await page.locator('p.error[role=alert]').first().innerText({ timeout: 15000 });
  await page.fill('#screening-title', 'UI Inválida ' + stamp);
  await page.fill('#screening-start', '2020-01-01T20:00');
  await page.getByRole('button', { name: 'Cadastrar sessão' }).click();
  const dateError = await page.locator('p.error[role=alert]').first().innerText({ timeout: 15000 });
  check(
    'Nova sessão inválida mostra erro',
    titleError.length > 0 && dateError.length > 0 && titleError !== dateError,
    'título="' + titleError + '", data="' + dateError + '"',
  );

  // Mapa de assentos inválido também é recusado na criação.
  await page.fill('#screening-title', 'UI Inválida ' + stamp);
  await page.fill('#screening-start', startValue);
  await page.fill('#screening-seats', '1A');
  await page.getByRole('button', { name: 'Cadastrar sessão' }).click();
  const seatsError = await page.locator('p.error[role=alert]').first().innerText({ timeout: 15000 });
  check('Mapa inválido no formulário é recusado', seatsError.includes('assento'), 'erro="' + seatsError + '"');

  await page.fill('#screening-title', programTitle);
  await page.fill('#screening-start', startValue);
  await page.fill('#seat-rows', '2');
  await page.fill('#seat-cols', '3');
  await page.getByRole('button', { name: 'Gerar mapa' }).click();
  await page.getByRole('button', { name: 'Cadastrar sessão' }).click();
  const programCard = () => page.locator('#admin-screenings .ticket-card', { hasText: programTitle });
  await programCard().waitFor({ timeout: 20000 });
  check('Sessão criada pelo formulário', true, programTitle + ' · ' + startValue);

  await programCard().getByRole('button', { name: 'Reabrir vendas' }).click();
  await programCard().getByRole('button', { name: 'Fechar vendas' }).waitFor({ timeout: 15000 });
  check('Abrir vendas pela Programação', true, 'vendas abertas');

  // KPI de sessões abertas acompanha o fechamento/reabertura de vendas.
  const kpiOpen = async () => Number((await page.locator('.admin-kpis .kpi strong').nth(0).innerText()).replace(/\D/g, ''));
  const openBefore = await kpiOpen();
  await programCard().getByRole('button', { name: 'Fechar vendas' }).click();
  await page.waitForFunction(
    (before) => Number((document.querySelector('.admin-kpis .kpi strong')?.textContent ?? '').replace(/\D/g, '')) === before - 1,
    openBefore,
    { timeout: 15000 },
  ).catch(() => undefined);
  const openAfterClose = await kpiOpen();
  await programCard().getByRole('button', { name: 'Reabrir vendas' }).click();
  await page.waitForFunction(
    (before) => Number((document.querySelector('.admin-kpis .kpi strong')?.textContent ?? '').replace(/\D/g, '')) === before,
    openBefore,
    { timeout: 15000 },
  ).catch(() => undefined);
  const openAfterReopen = await kpiOpen();
  check(
    'KPI de sessões abertas acompanha as vendas',
    openAfterClose === openBefore - 1 && openAfterReopen === openBefore,
    openBefore + ' -> ' + openAfterClose + ' -> ' + openAfterReopen,
  );

  // Cancelar a confirmação mantém as vendas abertas.
  page.off('dialog', acceptDialog);
  page.once('dialog', (dialog) => void dialog.dismiss());
  await programCard().getByRole('button', { name: 'Fechar vendas' }).click();
  await sleep(600);
  check(
    'Cancelar a confirmação mantém as vendas abertas',
    (await programCard().innerText()).includes('vendas abertas'),
    'vendas abertas após cancelar o diálogo',
  );
  page.on('dialog', acceptDialog);

  // Filtros da Programação: busca por título e chips de vendas.
  await page.fill('#screening-search', programTitle);
  await sleep(300);
  const searchedScreenings = await page.locator('#admin-screenings .ticket-card').allInnerTexts();
  check(
    'Busca de sessões filtra a Programação',
    searchedScreenings.length === 1 && searchedScreenings[0].includes(programTitle),
    'linhas=' + searchedScreenings.length,
  );
  await page.fill('#screening-search', '');
  await sleep(300);

  const screeningChips = page.locator('#admin-screenings .admin-filters .chip');
  await screeningChips.filter({ hasText: 'Vendas abertas' }).click();
  await sleep(300);
  const openScreenings = await page.locator('#admin-screenings .ticket-card').allInnerTexts();
  check(
    'Chip Vendas abertas filtra a Programação',
    openScreenings.length > 0 && openScreenings.every((text) => text.includes('vendas abertas')),
    'linhas=' + openScreenings.length,
  );
  await screeningChips.filter({ hasText: 'Vendas fechadas' }).click();
  await sleep(300);
  const closedScreenings = await page.locator('#admin-screenings .ticket-card').allInnerTexts();
  check(
    'Chip Vendas fechadas filtra a Programação',
    closedScreenings.every((text) => text.includes('vendas fechadas')),
    'linhas=' + closedScreenings.length,
  );
  await screeningChips.filter({ hasText: 'Todas' }).click();
  await sleep(300);

  // Mapa inválido é recusado e a edição continua aberta para correção.
  await programCard().getByRole('button', { name: 'Editar assentos' }).click();
  await page.locator('[id^=edit-seats-]').fill('1A');
  await page.getByRole('button', { name: 'Salvar mapa' }).click();
  const mapError = await page.locator('p.error[role=alert]').first().innerText({ timeout: 15000 });
  check('Mapa de assentos inválido mostra erro', mapError.length > 0, 'erro="' + mapError + '"');

  await page.locator('[id^=edit-seats-]').fill('A1, A1');
  await page.getByRole('button', { name: 'Salvar mapa' }).click();
  const duplicateError = await page.locator('p.error[role=alert]').first().innerText({ timeout: 15000 });
  check('Mapa com assentos duplicados mostra erro', duplicateError.includes('duplicados'), 'erro="' + duplicateError + '"');
  await page.getByRole('button', { name: 'Descartar' }).click();
  check('Descartar o mapa não altera a sessão', (await programCard().innerText()).includes('8 livres'), 'capacidade mantida');

  // Editar o mapa de assentos de uma sessão sem pedidos.
  await programCard().getByRole('button', { name: 'Editar assentos' }).click();
  await page.locator('[id^=edit-seats-]').fill('A1, A2, B1');
  await page.getByRole('button', { name: 'Salvar mapa' }).click();
  await page.waitForFunction(
    (title) => [...document.querySelectorAll('#admin-screenings .ticket-card')]
      .some((card) => card.innerText.includes(title) && card.innerText.includes('3 livres')),
    programTitle,
    { timeout: 15000 },
  );
  check('Editar assentos da sessão', true, 'livres 8 -> 3');

  // Barra de ocupação acompanha a capacidade editada.
  const progressState = await programCard().locator('.occupancy progress').evaluate((element) => ({
    value: element.value,
    max: element.max,
    label: element.getAttribute('aria-label'),
  }));
  check(
    'Barra de ocupação reflete a capacidade',
    progressState.max === 3 && progressState.value === 0 && (progressState.label ?? '').includes('3'),
    JSON.stringify(progressState),
  );

  // Conflito de horário ao editar: erro exibido e nada é salvo.
  const otherCard = page.locator('#admin-screenings .ticket-card').filter({ hasNotText: programTitle }).first();
  await otherCard.getByRole('button', { name: 'Editar', exact: true }).click();
  const otherStart = await page.locator('[id^=edit-start-]').inputValue();
  await otherCard.getByRole('button', { name: 'Cancelar edição' }).click();

  await programCard().getByRole('button', { name: 'Editar', exact: true }).click();
  await page.locator('[id^=edit-start-]').fill(otherStart);
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  const conflictError = await page.locator('p.error[role=alert]').first().innerText({ timeout: 15000 });
  check('Conflito de horário é recusado', conflictError.includes('sessão nesse horário'), 'erro="' + conflictError + '"');
  await page.getByRole('button', { name: 'Descartar' }).click();

  // Descartar a edição de título não altera a sessão.
  await programCard().getByRole('button', { name: 'Editar', exact: true }).click();
  await page.locator('[id^=edit-title-]').fill(programTitle + ' temporária');
  await page.getByRole('button', { name: 'Descartar' }).click();
  check(
    'Descartar a edição de título não altera a sessão',
    !(await programCard().innerText()).includes('temporária'),
    'título original mantido',
  );

  await programCard().getByRole('button', { name: 'Editar', exact: true }).click();
  const editedTitle = programTitle + ' editada';
  const titleInput = page.locator('[id^=edit-title-]');
  uiProgramScreeningId = ((await titleInput.getAttribute('id')) ?? '').replace('edit-title-', '');
  const startInput = page.locator('[id^=edit-start-]');
  const oldStart = await startInput.inputValue();
  const newStart = await page.evaluate((value) => {
    const date = new Date(value);
    date.setHours(date.getHours() + 1);
    const pad = (number) => String(number).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }, oldStart);
  await titleInput.fill(editedTitle);
  await startInput.fill(newStart);
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  const editedCard = () => page.locator('#admin-screenings .ticket-card', { hasText: editedTitle });
  await editedCard().waitFor({ timeout: 15000 });
  check('Editar título da sessão', true, editedTitle);

  // "Cancelar edição" fecha o formulário sem salvar.
  await programCard().getByRole('button', { name: 'Editar', exact: true }).click();
  await page.locator('[id^=edit-title-]').fill('cancelada temporária');
  await programCard().getByRole('button', { name: 'Cancelar edição' }).click();
  check(
    'Cancelar edição fecha sem salvar',
    (await page.locator('[id^=edit-title-]').count()) === 0 && !(await programCard().innerText()).includes('cancelada temporária'),
    'título editado mantido',
  );

  await editedCard().getByRole('button', { name: 'Editar', exact: true }).click();
  const savedStart = await page.locator('[id^=edit-start-]').inputValue();
  check('Editar data da sessão', savedStart === newStart, oldStart + ' -> ' + savedStart);
  await page.getByRole('button', { name: 'Descartar' }).click();

  await editedCard().getByRole('button', { name: 'Excluir' }).click();
  await editedCard().waitFor({ state: 'detached', timeout: 15000 }).catch(() => undefined);
  check('Excluir sessão pela Programação', (await editedCard().count()) === 0, 'sessão removida');
  uiProgramScreeningId = '';

  // Fluxo 9: checkout com meia-entrada (meia + consentimento) até o comprovante.
  await clearRateLimits();
  const halfScreening = await pickScreening(1, { requireHalf: true });
  let halfCheckout = null;
  if (halfScreening) {
    const itensMeia = encodeURIComponent(JSON.stringify([{ seat: halfScreening.seats[0], type: 'half', halfConfirmed: true }]));
    await page.goto(BASE + '/sessao/' + encodeURIComponent(halfScreening.screeningId) + '/checkout?itens=' + itensMeia, { waitUntil: 'load' });
    await page.locator('#name').waitFor({ timeout: 15000 });
    const meiaCard = await page.locator('.ticket-card').first().innerText();
    const totalMeia = await page.locator('.summary .price-line').innerText();
    await page.check('.consent-label input[type=checkbox]');
    const submitHalf = async () => {
      await page.getByRole('button', { name: /Reservar por 15 minutos/ }).click();
      return page.waitForURL(/\/reserva\/[0-9a-f-]{36}$/, { timeout: 25000 }).then(() => true).catch(() => false);
    };
    let halfNavigated = await submitHalf();
    if (!halfNavigated) halfNavigated = await submitHalf();
    const halfError = halfNavigated ? '' : await page.locator('p.error[role=alert]').first().innerText().catch(() => '');
    if (halfNavigated) {
      await page.getByText('Pré-reserva criada').first().waitFor({ timeout: 15000 });
      const receipt = await page.locator('.panel').first().innerText();
      halfCheckout = { meiaCard, totalMeia, receipt };
    } else {
      halfCheckout = { meiaCard, totalMeia, receipt: 'ERRO: ' + halfError };
    }
  }
  check(
    'Checkout com meia-entrada conclui até o comprovante',
    !!halfCheckout && halfCheckout.meiaCard.includes('Meia-entrada') &&
      halfCheckout.totalMeia.includes('20,00') && halfCheckout.receipt.includes('Meia-entrada'),
    halfCheckout ? 'total=' + halfCheckout.totalMeia.replace(/\n/g, ' ') + ', comprovante=' + halfCheckout.receipt.slice(0, 80).replace(/\n/g, ' ') : 'sem sessão com cota de meia',
  );

  // Checkout com itens inválidos: aviso de erro e botão de envio desabilitado.
  await page.goto(
    BASE + '/sessao/' + encodeURIComponent(alvo.screeningId) + '/checkout?itens=' + encodeURIComponent('[{"seat":"??","type":"full"}]'),
    { waitUntil: 'load' },
  );
  const invalidMessage = await page.getByText('Não encontramos assentos válidos').first().innerText({ timeout: 15000 });
  const submitDisabled = await page.getByRole('button', { name: /Reservar por 15 minutos/ }).isDisabled();
  check('Checkout com itens inválidos mostra erro e bloqueia o envio', submitDisabled, 'aviso="' + invalidMessage + '"');

  // Fluxo 9b: dados inválidos no checkout mostram o erro do servidor e não criam reserva.
  await clearRateLimits();
  const invalidScreening = await pickScreening(1);
  if (invalidScreening) {
    const itensInvalidos = encodeURIComponent(JSON.stringify([{ seat: invalidScreening.seats[0], type: 'full', halfConfirmed: false }]));
    await page.goto(BASE + '/sessao/' + encodeURIComponent(invalidScreening.screeningId) + '/checkout?itens=' + itensInvalidos, { waitUntil: 'load' });
    await page.locator('#name').waitFor({ timeout: 15000 });
    const beforeInvalid = await page.evaluate(async () => (await (await fetch('/api/minhas-reservas?limite=200')).json()).total);
    // Desativa a validação nativa para exercitar a validação do servidor.
    await page.evaluate(() => { document.querySelector('form.panel').noValidate = true; });
    await page.fill('#name', 'x');
    await page.fill('#phone', '123');
    await page.fill('#email', 'nao-e-email');
    await page.check('.consent-label input[type=checkbox]');
    await page.getByRole('button', { name: /Reservar por 15 minutos/ }).click();
    const invalidSubmitError = await page.locator('p.error[role=alert]').first().innerText({ timeout: 15000 });
    const afterInvalid = await page.evaluate(async () => (await (await fetch('/api/minhas-reservas?limite=200')).json()).total);
    check(
      'Checkout mostra erro de validação do servidor',
      invalidSubmitError.length > 0 && afterInvalid === beforeInvalid,
      'erro="' + invalidSubmitError + '", pedidos ' + beforeInvalid + ' -> ' + afterInvalid,
    );
  }

  // Fluxo 10: checkout recusa assento que virou indisponível entre a escolha e o envio.
  await clearRateLimits();
  const conflictScreening = await pickScreening(1);
  if (!conflictScreening) {
    check('Checkout recusa assento já reservado', false, 'nenhuma sessão com assento livre');
  } else {
    const conflictContext = await browser.newContext();
    let heldId = '';
    try {
      const conflictPage = await conflictContext.newPage();
      await conflictPage.goto(BASE + '/', { waitUntil: 'load' });
      const held = await conflictPage.evaluate(async ({ screeningId, seat }) => {
        const response = await fetch('/api/pedidos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
          body: JSON.stringify({
            screeningId,
            seats: [{ seat, type: 'full', halfConfirmed: false }],
            buyer: { name: 'Outro Cliente', phone: '14999999999' },
            dataNoticeAccepted: true,
          }),
        });
        const order = await response.json();
        return { status: response.status, id: order.id };
      }, { screeningId: conflictScreening.screeningId, seat: conflictScreening.seats[0] });
      heldId = held.id ?? '';
      check('Assento reservado por outro cliente', held.status === 201, JSON.stringify(held));

      const before = await page.evaluate(async () => (await (await fetch('/api/minhas-reservas?limite=200')).json()).total);
      const itensConflito = encodeURIComponent(JSON.stringify([{ seat: conflictScreening.seats[0], type: 'full', halfConfirmed: false }]));
      await page.goto(BASE + '/sessao/' + encodeURIComponent(conflictScreening.screeningId) + '/checkout?itens=' + itensConflito, { waitUntil: 'load' });
      await page.locator('#name').waitFor({ timeout: 15000 });
      await page.check('.consent-label input[type=checkbox]');
      const submitConflict = async () => {
        await page.getByRole('button', { name: /Reservar por 15 minutos/ }).click();
        return page.locator('p.error[role=alert]').first()
          .innerText({ timeout: 25000 })
          .catch(async () => 'SEM ERRO - URL=' + page.url());
      };
      let conflictMessage = await submitConflict();
      if (conflictMessage.startsWith('SEM ERRO')) conflictMessage = await submitConflict();
      const after = await page.evaluate(async () => (await (await fetch('/api/minhas-reservas?limite=200')).json()).total);
      check(
        'Checkout recusa assento já reservado',
        conflictMessage.includes('já foram reservados') && after === before,
        'erro="' + conflictMessage + '", pedidos ' + before + ' -> ' + after,
      );
    } finally {
      if (heldId) {
        await fetch(BASE + '/api/admin/pedidos/' + heldId, {
          method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel', verifiedHalfSeats: [] }),
        }).catch(() => null);
      }
      await conflictContext.close();
    }
  }

  // Fluxo 11: cadastro pela tela /entrar (contexto isolado para não trocar a sessão do teste).
  const signupEmail = 'ui.cadastro.' + stamp + '@example.com';
  const signupContext = await browser.newContext();
  try {
    const signupPage = await signupContext.newPage();
    await signupPage.goto(BASE + '/entrar', { waitUntil: 'load' });
    await signupPage.getByRole('button', { name: 'Criar conta', exact: true }).click();
    await signupPage.fill('#account-name', 'Cadastro UI');
    await signupPage.fill('#account-email', signupEmail);
    await signupPage.fill('#account-phone', '14988887777');
    await signupPage.fill('#account-password', 'senha-cadastro-123');
    await signupPage.getByRole('button', { name: 'Criar conta e entrar' }).click();
    await signupPage.waitForURL('**/conta', { timeout: 15000 });
    check('Cadastro pela tela /entrar', signupPage.url().endsWith('/conta'), signupPage.url());
    const signupHeader = await signupPage.locator('.panel h2').first().innerText();
    check('Conta criada aparece em /conta', signupHeader === 'Cadastro UI', 'nome=' + signupHeader);

  await signupPage.goto(BASE + '/admin', { waitUntil: 'load' });
  await signupPage.locator('#account-login-email').waitFor({ timeout: 15000 });
  const apiDenied = await signupPage.evaluate(async () => (await fetch('/api/admin/sessoes')).status);
  check('Cliente não acessa o painel', apiDenied === 401, 'API /api/admin/sessoes HTTP ' + apiDenied);
    const signupMe = await signupPage.evaluate(async () => (await fetch('/api/auth/me')).json());
    signupId = signupMe?.user?.id ?? '';
  } finally {
    await signupContext.close();
  }

  // Fluxo 12: sessão lotada (único assento reservado) na home e no mapa.
  await clearRateLimits();
  const lotadaTitle = 'UI Lotada ' + stamp;
  let lotadaScreeningId = '';
  let lotadaHeldId = '';
  const lotadaContext = await browser.newContext();
  try {
    const lotada = await (async () => {
      const base = Date.now() + 47 * 24 * 60 * 60 * 1000;
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const response = await fetch(BASE + '/api/admin/sessoes', {
          method: 'POST',
          headers: admin,
          body: JSON.stringify({
            title: lotadaTitle,
            startsAt: new Date(base + attempt * 7 * 60 * 1000).toISOString(),
            seats: ['A1'],
          }),
        });
        if (response.status === 201) return response.json();
        if (response.status !== 409) return null;
      }
      return null;
    })();
    lotadaScreeningId = lotada?.id ?? '';
    check('Sessão de 1 assento criada', !!lotadaScreeningId, String(lotadaScreeningId));
    if (lotadaScreeningId) {
      await fetch(BASE + '/api/admin/sessoes/' + lotadaScreeningId, {
        method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: true }),
      });
      const lotadaPage = await lotadaContext.newPage();
      await lotadaPage.goto(BASE + '/', { waitUntil: 'load' });
      const held = await lotadaPage.evaluate(async ({ screeningId }) => {
        const response = await fetch('/api/pedidos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
          body: JSON.stringify({
            screeningId,
            seats: [{ seat: 'A1', type: 'full', halfConfirmed: false }],
            buyer: { name: 'Lotada UI', phone: '14999999999' },
            dataNoticeAccepted: true,
          }),
        });
        const order = await response.json();
        return { status: response.status, id: order.id };
      }, { screeningId: lotadaScreeningId });
      lotadaHeldId = held.id ?? '';
      check('Único assento reservado', held.status === 201, JSON.stringify(held));

      await page.goto(BASE + '/', { waitUntil: 'load' });
      const lotadaRow = page.locator('.session', { hasText: lotadaTitle });
      await lotadaRow.waitFor({ timeout: 15000 });
      const lotadaButton = lotadaRow.getByRole('button', { name: 'Sessão lotada' });
      check('Home mostra "Sessão lotada"', await lotadaButton.isDisabled(), 'botão desabilitado');

      await page.goto(BASE + '/sessao/' + encodeURIComponent(lotadaScreeningId) + '/assentos', { waitUntil: 'load' });
      await page.getByRole('group', { name: 'Mapa de assentos' }).waitFor({ timeout: 15000 });
      const takenSeats = await page.locator('.seat.taken').count();
      const continueDisabled = await page.getByRole('button', { name: /Continuar/ }).isDisabled();
      check('Mapa lotado desabilita o continuar', takenSeats === 1 && continueDisabled, 'tomados=' + takenSeats + ', continuar desabilitado=' + continueDisabled);




      // Cota de meia parcial: uma meia já usada mantém a meia disponível (sessão exclusiva).
      if (process.env.DATABASE_URL) {
        const partialResponse = await fetch(BASE + '/api/admin/sessoes', {
          method: 'POST', headers: admin,
          body: JSON.stringify({ title: 'UI Cota ' + stamp, startsAt: new Date(Date.now() + 50 * 86400000).toISOString(), seats: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'] }),
        });
        const partial = partialResponse.status === 201 ? await partialResponse.json() : null;
        if (partial?.id) {
          let heldHalfId = '';
          try {
            await fetch(BASE + '/api/admin/sessoes/' + partial.id, { method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: true }) });
            const held = await page.evaluate(async (screeningId) => {
              const response = await fetch('/api/pedidos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
                body: JSON.stringify({ screeningId, seats: [{ seat: 'A1', type: 'half', halfConfirmed: true }], buyer: { name: 'Conta UI', phone: '14999999999' }, dataNoticeAccepted: true }),
              });
              const order = await response.json();
              return { status: response.status, id: order.id };
            }, partial.id);
            heldHalfId = held.id ?? '';
            await page.goto(BASE + '/sessao/' + encodeURIComponent(partial.id) + '/assentos', { waitUntil: 'load' });
            await page.getByRole('group', { name: 'Mapa de assentos' }).waitFor({ timeout: 15000 });
            await page.evaluate(() => {
              const originalFetch = window.fetch;
              window.__seatFetches = [];
              window.fetch = async (...args) => {
                const response = await originalFetch(...args);
                if (String(args[0]).includes('/assentos')) {
                  const status = response.status;
                  const clone = response.clone();
                  clone.json()
                    .then((data) => window.__seatFetches.push({ status, half: data.halfTicketsRemaining }))
                    .catch(() => window.__seatFetches.push({ status, half: 'json-error' }));
                }
                return response;
              };
            });
            await page.locator('.seat:not(.taken)').first().click();
            await page.getByRole('button', { name: /Continuar com 1 assento/ }).click();
            await page.waitForURL(/\/ingressos\?assentos=/, { timeout: 15000 });
            await page.locator('.ticket-card').first().waitFor({ timeout: 15000 });
            await sleep(500);
            const report = await page.evaluate(async (screeningId) => ({
              fetches: window.__seatFetches ?? [],
              label: document.querySelector('.summary small')?.textContent ?? '',
              direct: (await (await fetch('/api/sessoes/' + encodeURIComponent(screeningId) + '/assentos')).json()).halfTicketsRemaining,
            }), partial.id);
            let label = report.label;
            let retried = false;
            if (report.direct >= 1 && !label.includes(String(report.direct))) {
              retried = true;
              await page.reload({ waitUntil: 'load' });
              await page.locator('.ticket-card').first().waitFor({ timeout: 15000 });
              label = await page.locator('.summary small').first().innerText();
            }
            check(
              'Cota de meia parcial mantém a meia disponível',
              report.direct >= 1 && label.includes(String(report.direct)),
              'id=' + partial.id + ', fetches=' + JSON.stringify(report.fetches) + ', rótulo="' + label + '", direto=' + report.direct + ', recarregou=' + retried,
            );
          } finally {
            if (heldHalfId) await fetch(BASE + '/api/admin/pedidos/' + heldHalfId, { method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel', verifiedHalfSeats: [] }) }).catch(() => null);
            await fetch(BASE + '/api/admin/sessoes/' + partial.id, { method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }) }).catch(() => null);
          }
        }
      }

      // Assento ocupado não é selecionável.
      await page.evaluate(() => document.querySelector('.seat.taken')?.click());
      await sleep(200);
      const selectedAfterTaken = await page.locator('.seat.selected').count();
      check('Assento ocupado não é selecionável', selectedAfterTaken === 0, 'selecionados=' + selectedAfterTaken);
      // Sessão com pedidos não pode ter assentos editados pelo painel.
      await page.goto(BASE + '/admin', { waitUntil: 'load' });
      await page.locator('#admin-screenings').waitFor({ timeout: 20000 });
      await page.fill('#screening-search', lotadaTitle);
      const lotadaCard = page.locator('#admin-screenings .ticket-card', { hasText: lotadaTitle });
      await lotadaCard.waitFor({ timeout: 15000 });
      const editSeats = lotadaCard.getByRole('button', { name: 'Editar assentos' });
      const editSeatsTitle = await editSeats.getAttribute('title');
      check(
        'Sessão com pedidos bloqueia a edição de assentos',
        await editSeats.isDisabled() && editSeatsTitle === 'Sessão com pedidos não pode ter o mapa alterado',
        'desabilitado=' + (await editSeats.isDisabled()) + ', title="' + editSeatsTitle + '"',
      );
      const deleteButton = lotadaCard.getByRole('button', { name: 'Excluir' });
      const deleteTitle = await deleteButton.getAttribute('title');
      check(
        'Sessão com pedidos bloqueia a exclusão',
        await deleteButton.isDisabled() && deleteTitle === 'Sessão com pedidos não pode ser excluída',
        'desabilitado=' + (await deleteButton.isDisabled()) + ', title="' + deleteTitle + '"',
      );
      await page.fill('#screening-search', '');
    }
  } finally {
    if (lotadaHeldId) {
      await fetch(BASE + '/api/admin/pedidos/' + lotadaHeldId, {
        method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel', verifiedHalfSeats: [] }),
      }).catch(() => null);
    }
    if (lotadaScreeningId) {
      await fetch(BASE + '/api/admin/sessoes/' + lotadaScreeningId, {
        method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }),
      }).catch(() => null);
    }
    await lotadaContext.close();
  }

  // Fluxo 13: navegação da home até o mapa de assentos pela programação.
  await page.goto(BASE + '/', { waitUntil: 'load' });
  const sessionLink = page.locator('.sessions a.session-btn').first();
  await sessionLink.waitFor({ timeout: 15000 });
  const sessionHref = await sessionLink.getAttribute('href');
  await sessionLink.click();
  await page.waitForURL(BASE + sessionHref, { timeout: 15000 });
  await page.getByRole('group', { name: 'Mapa de assentos' }).waitFor({ timeout: 15000 });
  check('Home leva ao mapa de assentos', true, sessionHref);

  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.getByRole('link', { name: /Escolher sessão/ }).click();
  const heroTargetVisible = await page.waitForFunction(() => {
    const rect = document.querySelector('#sessoes')?.getBoundingClientRect();
    return !!rect && rect.top < window.innerHeight && rect.bottom > 0;
  }, undefined, { timeout: 10000 }).then(() => true).catch(() => false);
  check('Herói leva à programação', heroTargetVisible, 'hash=' + (await page.evaluate(() => location.hash)));

  // Fluxo 12b: banner de instalação do PWA (evento sintético; headless não dispara o real).
  const installContext = await browser.newContext({ viewport: { width: 360, height: 740 } });
  try {
    const installPage = await installContext.newPage();
    await installPage.goto(BASE + '/', { waitUntil: 'load' });
    const dispatchInstall = () => installPage.evaluate(() => {
      const event = new Event('beforeinstallprompt');
      event.prompt = async () => { window.__installPrompted = true; };
      event.userChoice = Promise.resolve({ outcome: 'accepted' });
      window.dispatchEvent(event);
    });
    // O listener só existe depois da hidratação: reenvia o evento até o banner aparecer.
    let appeared = false;
    for (let attempt = 0; attempt < 25 && !appeared; attempt += 1) {
      await dispatchInstall();
      await sleep(200);
      appeared = (await installPage.getByRole('region', { name: 'Instalar aplicativo' }).count()) > 0;
    }
    const banner = installPage.getByRole('region', { name: 'Instalar aplicativo' });
    check('Banner de instalação aparece', appeared, appeared ? (await banner.innerText()).replace(/\n/g, ' | ') : 'não apareceu');
    const bannerOverflow = await installPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    check('Banner de instalação cabe no celular', !bannerOverflow, 'overflow=' + bannerOverflow);

    // "Instalar app" chama o prompt do navegador e fecha o banner.
    await banner.getByRole('button', { name: 'Instalar app' }).click();
    await sleep(200);
    const prompted = await installPage.evaluate(() => window.__installPrompted === true);
    const bannerGoneAfterInstall = (await installPage.getByRole('region', { name: 'Instalar aplicativo' }).count()) === 0;
    check('Instalar app chama o prompt do navegador', prompted && bannerGoneAfterInstall, 'prompt=' + prompted);

    // Reabre para testar o "Agora não" (que persiste a dispensa).
    await dispatchInstall();
    await installPage.getByRole('region', { name: 'Instalar aplicativo' }).waitFor({ timeout: 10000 });
    await banner.getByRole('button', { name: 'Agora não' }).click();
    const dismissed = await installPage.evaluate(() => localStorage.getItem('meqe-install-dismissed'));
    const bannerGone = (await installPage.getByRole('region', { name: 'Instalar aplicativo' }).count()) === 0;
    check('Agora não dispensa o banner', bannerGone && dismissed === '1', 'flag=' + dismissed);

    await installPage.reload({ waitUntil: 'load' });
    await dispatchInstall();
    await sleep(300);
    const bannerAfterReload = await installPage.getByRole('region', { name: 'Instalar aplicativo' }).count();
    check('Banner não volta após dispensado', bannerAfterReload === 0, 'banner=' + bannerAfterReload);
  } finally {
    await installContext.close();
  }

  // Fluxo 12c: sessão inexistente no mapa mostra a página 404 do app.
  const notFoundResponse = await page.goto(BASE + '/sessao/01-01-2031-20h00/assentos', { waitUntil: 'load' });
  await page.getByText('Essa página saiu de cartaz.').waitFor({ timeout: 15000 });
  const notFoundText = await page.locator('.notfound').innerText();
  check(
    'Sessão inexistente mostra 404',
    notFoundText.includes('404') && notFoundText.includes('saiu de cartaz'),
    'HTTP ' + (notFoundResponse?.status() ?? '-') + ' · ' + notFoundText.split('\n').filter(Boolean).slice(0, 2).join(' | '),
  );

  // Fluxo 12d: navegação do cabeçalho em tela de celular.
  const mobileContext = await browser.newContext({ viewport: { width: 360, height: 740 } });
  try {
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto(BASE + '/', { waitUntil: 'load' });
    await mobilePage.getByRole('navigation', { name: 'Navegação principal' })
      .getByRole('link', { name: 'Minhas reservas' }).click();
    await mobilePage.waitForURL('**/reserva', { timeout: 15000 });
    check('Navegação no celular leva a Minhas reservas', true, mobilePage.url());
    const mobileScreening = await pickScreening(1);
    if (mobileScreening) {
      await mobilePage.goto(BASE + '/sessao/' + encodeURIComponent(mobileScreening.screeningId) + '/assentos', { waitUntil: 'load' });
      await mobilePage.getByRole('group', { name: 'Mapa de assentos' }).waitFor({ timeout: 15000 });
      await mobilePage.locator('.seat:not(.taken)').first().click();
      const mobileSummary = await mobilePage.locator('.selected-seats').innerText();
      check('Selecionar assento no celular', mobileSummary !== 'Nenhum', 'resumo=' + mobileSummary);
    }
  } finally {
    await mobileContext.close();
  }

  // Fluxo 13: navegação pelo rodapé (meia-entrada e privacidade).
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.locator('.footer').getByRole('link', { name: 'Meia-entrada' }).click();
  await page.waitForURL('**/meia-entrada', { timeout: 15000 });
  await page.getByText('Documentos aceitos').waitFor({ timeout: 15000 });
  check('Rodapé leva à página de meia-entrada', true, page.url());
  await page.locator('.footer').getByRole('link', { name: 'Política de privacidade' }).click();
  await page.waitForURL('**/privacidade', { timeout: 15000 });
  await page.getByRole('heading', { name: 'Política de privacidade' }).waitFor({ timeout: 15000 });
  check('Rodapé leva à política de privacidade', true, page.url());

  // Fluxo 13b: navegação pelo cabeçalho.
  await page.goto(BASE + '/', { waitUntil: 'load' });
  const mainNav = page.locator('.main-nav');
  await mainNav.getByRole('link', { name: 'Minhas reservas' }).click();
  await page.waitForURL('**/reserva', { timeout: 15000 });
  check('Cabeçalho leva a Minhas reservas', true, page.url());
  await mainNav.getByRole('link', { name: 'Equipe' }).click();
  await page.waitForURL('**/admin', { timeout: 15000 });
  check('Cabeçalho leva ao painel da equipe', true, page.url());
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await mainNav.getByRole('link', { name: /Conta/ }).click();
  await page.waitForURL('**/conta', { timeout: 15000 });
  check('Cabeçalho leva à conta logada', true, page.url());

  // Fluxo 14: comprovante inexistente mostra erro em vez de tela vazia.
  await page.goto(BASE + '/reserva/' + fakeOrderId, { waitUntil: 'load' });
  await page.getByText('A reserva não foi encontrada.').waitFor({ timeout: 15000 });
  check('Comprovante inexistente mostra erro', true, 'mensagem exibida');

  // Fluxo 15: exclusão da conta pela tela /conta (por último: encerra a sessão do teste).
  await page.goto(BASE + '/conta', { waitUntil: 'load' });
  await page.locator('.panel h2').first().waitFor({ timeout: 15000 });
  const deleteDetails = page.locator('details', { hasText: 'Baixar ou excluir meus dados' });
  await deleteDetails.locator('summary').click();
  await deleteDetails.locator('#delete-password').fill(accountPassword);
  await deleteDetails.getByRole('button', { name: 'Excluir conta definitivamente' }).click();
  await deleteDetails.getByText('Marque a confirmação').waitFor({ timeout: 5000 });
  check('Exclusão exige a confirmação marcada', true, 'aviso exibido sem a confirmação');

  await deleteDetails.getByRole('checkbox').check();
  await deleteDetails.getByRole('button', { name: 'Excluir conta definitivamente' }).click();
  await page.waitForURL(BASE + '/', { timeout: 15000 });
  const afterAccountDelete = await page.evaluate(async () => (await (await fetch('/api/auth/me')).json()).user);
  check(
    'Exclusão da conta pela tela redireciona e encerra a sessão',
    afterAccountDelete === null,
    'URL=' + page.url() + ', me=' + JSON.stringify(afterAccountDelete),
  );
  accountDeleted = true;
} catch (error) {
  check('Execução sem exceções', false, String(error).slice(0, 800) + ' | url=' + (page ? page.url() : '-'));
} finally {
  // Limpeza: remove a conta alvo e a conta do teste (anonimiza os pedidos), e fecha o navegador.
  if (targetId) {
    const removed = await fetch(BASE + '/api/admin/contas/' + targetId, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + TOKEN },
    }).catch(() => null);
    check('Conta alvo removida', removed?.ok === true, 'HTTP ' + (removed?.status ?? '-'));
  }
  if (page && !accountDeleted) {
    const cleanup = await page.evaluate(async (password) => {
      const response = await fetch('/api/auth/conta', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      return response.status;
    }, accountPassword).catch(() => 0);
    check('Conta de teste excluída', cleanup === 200, 'HTTP ' + cleanup);
  }
  for (const screeningId of reopenedScreeningIds) {
    await fetch(BASE + '/api/admin/sessoes/' + screeningId, {
      method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }),
    }).catch(() => null);
    console.log('INFO | vendas da sessão ' + screeningId + ' fechadas de novo');
  }
  if (signupId) {
    const removedSignup = await fetch(BASE + '/api/admin/contas/' + signupId, {
      method: 'DELETE', headers: admin,
    }).catch(() => null);
    check('Conta do cadastro removida', removedSignup?.ok === true, 'HTTP ' + (removedSignup?.status ?? '-'));
  }
  if (uiProgramScreeningId) {
    const removedProgram = await fetch(BASE + '/api/admin/sessoes/' + uiProgramScreeningId, {
      method: 'DELETE', headers: admin,
    }).catch(() => null);
    check('Sessão da Programação removida na limpeza', removedProgram?.ok === true, 'HTTP ' + (removedProgram?.status ?? '-'));
  }
  if (uiScreeningId) {
    await fetch(BASE + '/api/admin/sessoes/' + uiScreeningId, {
      method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }),
    }).catch(() => null);
    const removed = await fetch(BASE + '/api/admin/sessoes/' + uiScreeningId, {
      method: 'DELETE', headers: admin,
    }).catch(() => null);
    check('Sessão de teste removida', removed?.ok === true, 'HTTP ' + (removed?.status ?? '-'));
  }
  if (browser) await browser.close();
}

const failed = results.filter((item) => !item.ok).length;
console.log('\nRESULTADO: ' + (results.length - failed) + '/' + results.length + ' verificações passaram' + (failed ? ' — ' + failed + ' FALHARAM' : ' — TUDO OK'));
process.exitCode = failed ? 1 : 0;
