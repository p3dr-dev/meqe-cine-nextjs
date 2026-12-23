import { chromium } from 'playwright-core';

const BASE = 'http://localhost:3000';
const TOKEN = process.env.CINEMA_ADMIN_TOKEN;
const admin = { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let screening = null;
for (let attempt = 0; attempt < 8 && !screening; attempt += 1) {
  const response = await fetch(BASE + '/api/admin/sessoes', {
    method: 'POST', headers: admin,
    body: JSON.stringify({ title: 'Diag Cota ' + Date.now(), startsAt: new Date(Date.now() + (60 + attempt) * 86400000).toISOString(), seats: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'] }),
  });
  if (response.status === 201) screening = await response.json();
}
if (!screening) throw new Error('não criou a sessão');
await fetch(BASE + '/api/admin/sessoes/' + screening.id, { method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: true }) });

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await (await browser.newContext()).newPage();
try {
  await page.goto(BASE + '/sessao/' + encodeURIComponent(screening.id) + '/assentos', { waitUntil: 'load' });
  await page.getByRole('group', { name: 'Mapa de assentos' }).waitFor({ timeout: 15000 });

  const held = await page.evaluate(async (screeningId) => {
    const response = await fetch('/api/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ screeningId, seats: [{ seat: 'A1', type: 'half', halfConfirmed: true }], buyer: { name: 'Diag', phone: '14999999999' }, dataNoticeAccepted: true }),
    });
    const order = await response.json();
    return { status: response.status, id: order.id };
  }, screening.id);
  console.log('hold:', JSON.stringify(held));

  await page.evaluate(() => {
    const originalFetch = window.fetch;
    window.__seatFetches = [];
    window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      if (String(args[0]).includes('/assentos')) {
        const clone = response.clone();
        clone.json().then((data) => window.__seatFetches.push({ url: String(args[0]), half: data.halfTicketsRemaining })).catch(() => {});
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
    fetches: window.__seatFetches,
    label: document.querySelector('.summary small')?.textContent,
    direct: (await (await fetch('/api/sessoes/' + encodeURIComponent(screeningId) + '/assentos')).json()).halfTicketsRemaining,
  }), screening.id);
  console.log('diagnostico:', JSON.stringify(report, null, 1));

  if (held.id) await fetch(BASE + '/api/admin/pedidos/' + held.id, { method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel', verifiedHalfSeats: [] }) });
} finally {
  await browser.close();
  await fetch(BASE + '/api/admin/sessoes/' + screening.id, { method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }) });
  console.log('limpeza concluida');
}
