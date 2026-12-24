#!/usr/bin/env node
/**
 * Conferência de responsividade: abre as páginas principais em larguras de
 * celular (360), tablet (768) e desktop (1280) e acusa overflow horizontal.
 * Uso: com o servidor no ar: node scripts/responsive-check.mjs
 * Requer o Edge instalado (playwright-core usa o navegador do sistema).
 */
import { chromium } from 'playwright-core';

const BASE = process.env.E2E_BASE_URL ?? process.env.APP_BASE_URL ?? 'http://localhost:3000';
const sizes = [
  ['celular', 360, 740],
  ['tablet', 768, 1024],
  ['desktop', 1280, 800],
];

const sessoes = await (await fetch(BASE + '/api/sessoes')).json();
const first = sessoes.screenings?.[0]?.id;
const paths = ['/', '/reserva', '/entrar', '/meia-entrada', '/privacidade', '/admin', '/conta',
  ...(first ? ['/sessao/' + encodeURIComponent(first) + '/assentos', '/sessao/' + encodeURIComponent(first) + '/ingressos?assentos=A1,A2'] : [])];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const problems = [];
for (const [name, width, height] of sizes) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  for (const path of paths) {
    await page.goto(BASE + path, { waitUntil: 'load' });
    await page.waitForTimeout(700);
    const info = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflowing: [...document.querySelectorAll('body *')]
        .filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.right > window.innerWidth + 1;
        })
        .slice(0, 4)
        .map((el) => el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ').filter(Boolean).slice(0, 2).join('.') : '')),
    }));
    const overflow = info.scrollWidth > info.innerWidth + 1;
    if (overflow) problems.push({ size: name, path, scrollWidth: info.scrollWidth, elements: info.overflowing });
    console.log((overflow ? 'OVERFLOW' : 'ok      ') + ' | ' + name + ' ' + width + 'px | ' + path + (overflow ? ' | scrollWidth=' + info.scrollWidth + ' | ' + info.overflowing.join(', ') : ''));
  }
  await context.close();
}
await browser.close();
console.log('');
console.log(problems.length ? 'RESUMO: ' + problems.length + ' página(s) com overflow horizontal' : 'RESUMO: nenhuma página com overflow horizontal');
process.exitCode = problems.length ? 1 : 0;
