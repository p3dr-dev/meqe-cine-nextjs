#!/usr/bin/env node
/**
 * Aceite executável do Sprint A · UX-01..UX-06
 * Dona: Head de Design (UX/UI) · Implementação: Frontend
 * Uso: node company/design/check-sprint-a.mjs
 *
 * 6 verificações estruturais (o CSS realmente mudou) +
 * 7 de contraste (as cores propostas passam WCAG).
 */
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');

function lum(hex) {
  const channels = hex.replace('#', '').match(/../g).map((h) => parseInt(h, 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

let failures = 0;
function check(label, ok, detail = '') {
  console.log((ok ? 'PASS' : 'FAIL') + ' · ' + label + (detail ? ' · ' + detail : ''));
  if (!ok) failures += 1;
}
function minContrast(label, fg, bg, min) {
  const value = ratio(fg, bg);
  check(label, value >= min, fg + ' sobre ' + bg + ' = ' + value.toFixed(2) + ':1 (mínimo ' + min + ':1)');
}
function rule(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = [...css.matchAll(new RegExp(escaped + '\\{([^}]*)\\}', 'g'))];
  return matches.map((m) => m[1]).join(';');
}

// ---------- estruturais ----------
check('UX-05 · :root declara color-scheme:dark', /color-scheme\s*:\s*dark/.test(css));

const dot = rule('.dot');
const legendDot = rule('.legend .dot');
check(
  'UX-01 · .dot usa o verde do assento',
  dot.includes('#1b3a27') &&
    dot.includes('#52765b') &&
    legendDot.includes('display:inline-block') &&
    legendDot.includes('border-radius:3px') &&
    legendDot.includes('margin-right:6px'),
  (legendDot + ' | ' + dot).trim(),
);

check(
  'UX-02 · foco visível em a, button, select, textarea e summary',
  ['a:focus-visible', 'button:focus-visible', 'select:focus-visible', 'textarea:focus-visible', 'summary:focus-visible']
    .every((selector) => css.includes(selector)),
);

const sessionSeats = rule('.session-seats');
check('UX-04 · .session-seats com 11px e opacidade 1', /font-size:\s*11px/.test(sessionSeats) && /opacity:\s*1/.test(sessionSeats), sessionSeats.trim());

check('UX-06 · .pill não é mais escondido no mobile', !css.includes('.pill{display:none}'));

check('UX-03 · scrim dos cartazes presente', /\.movie-poster:after\{[^}]*linear-gradient/.test(css));

// ---------- contraste ----------
minContrast('UX-01 · borda do assento livre × painel', '#52765b', '#152119', 3);
minContrast('UX-01 · borda do assento ocupado × painel', '#a06b62', '#152119', 3);
minContrast('UX-02 · anel de foco × painel', '#ffb3a7', '#152119', 4.5);
minContrast('UX-04 · texto da sessão × ponta clara', '#ffffff', '#c9363c', 4.5);
minContrast('UX-03 · rótulo × scrim tone-1', '#ffffff', '#654a1b', 4.5);
minContrast('UX-03 · rótulo × scrim tone-2', '#ffffff', '#1b3765', 4.5);
minContrast('UX-03 · rótulo × scrim tone-3', '#ffffff', '#154730', 4.5);

console.log(failures === 0 ? '\nSprint A aprovado: 13/13.' : `\nSprint A reprovado: ${failures} verificação(ões) pendente(s).`);
process.exit(failures === 0 ? 0 : 1);