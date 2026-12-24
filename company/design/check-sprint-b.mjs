#!/usr/bin/env node
// Aceite executavel do Sprint B (UX-08/09/10/17/18/19) - verificacoes estruturais no codigo aplicado.
// Dona: Head de Design (UX/UI). Implementacao: Frontend. Uso: node company/design/check-sprint-b.mjs
// Nao substitui a medicao visual/leitor de tela (sprint-b-visual-checklist.md).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
function read(rel) { return readFileSync(join(root, rel), 'utf8'); }
function norm(s) { return s.replace(/\s+/g, ' '); }
function count(text, needle) { return text.split(needle).length - 1; }

const order = read('components/OrderStatus.tsx');
const schedule = read('components/SessionSchedule.tsx');
const tickets = read('components/TicketChooser.tsx');
const seats = read('components/SeatPicker.tsx');
const nav = read('components/MainNav.tsx');
const css = read('app/globals.css');
const pageAssentos = read(join('app', 'sessao', '[id]', 'assentos', 'page.tsx'));
const pageIngressos = read(join('app', 'sessao', '[id]', 'ingressos', 'page.tsx'));
const pageCheckout = read(join('app', 'sessao', '[id]', 'checkout', 'page.tsx'));

let failures = 0;
function check(label, ok, detail) {
  console.log((ok ? 'PASS' : 'FAIL') + ' · ' + label + (detail ? ' · ' + detail : ''));
  if (!ok) failures += 1;
}
const orderNorm = norm(order);
const scheduleNorm = norm(schedule);
const seatsNorm = norm(seats);

// UX-08 OrderStatus: erro com recuperacao
check('UX-08 · ramo de erro com role=alert',
  order.includes('error && !order') && order.includes('role="alert"'));
check('UX-08 · retry + duas saidas',
  order.includes('Tentar novamente') && order.includes('href="/reserva"') && order.includes('Ver programação'));
const idxLimpa = order.indexOf("setError('')");
const idxFetch = order.indexOf('/api/pedidos/');
check('UX-08 · refresh limpa o erro antes do fetch',
  idxLimpa >= 0 && idxFetch >= 0 && idxLimpa < idxFetch);
check('UX-08 · loading anunciado antes do erro',
  order.includes('Carregando a reserva') && order.includes('role="status"'));

// UX-09 SessionSchedule: retry da programacao
check('UX-09 · AbortController com cleanup',
  schedule.includes('new AbortController()') && schedule.includes('controller.abort()'));
check('UX-09 · finally protegido contra abort',
  schedule.includes('if (!controller.signal.aborted) setLoading(false)'));
check('UX-09 · retry volta ao loading e incrementa attempt',
  scheduleNorm.includes('setLoading(true); setUnavailable(false); setAttempt((a) => a + 1)'));
check('UX-09 · dep [attempt] + aviso de indisponibilidade',
  schedule.includes('[attempt]') && schedule.includes('temporariamente indisponível'));

// UX-10 TicketChooser: estado vazio
check('UX-10 · notice + CTA sem selecao',
  tickets.includes('Nenhum assento foi escolhido para esta sessão.') &&
  tickets.includes('Escolher assentos') && tickets.includes('/assentos'));
check('UX-10 · summary so com selecao',
  tickets.includes('seats.length > 0'));
check('UX-10 · guarda em continueNext',
  tickets.includes('function continueNext()') && tickets.includes('if (!seats.length)'));

// UX-17 SeatPicker: limite de assentos
check('UX-17 · guarda do 11o assento sem mudar estado',
  seatsNorm.includes('selected.length >= MAX_SEATS') && seatsNorm.includes('setLimitHit(true); return;'));
check('UX-17 · toggle valido limpa o aviso',
  seats.includes('setLimitHit(false)'));
check('UX-17 · mensagem anunciada no resumo',
  seats.includes('Limite de 10 assentos. Remova um para escolher outro.') && seats.includes('role="status"'));

// UX-18 OrderStatus: anuncio de copia
check('UX-18 · anuncio sr-only da copia',
  order.includes('Código da reserva copiado') && order.includes('aria-live="polite"') && order.includes('sr-only'));
check('UX-18 · timer em useRef com clear antes e no unmount',
  order.includes('useRef') && order.includes('copyTimer.current = setTimeout') &&
  count(order, 'clearTimeout(copyTimer.current)') >= 2,
  'clearTimeout(copyTimer.current) x' + count(order, 'clearTimeout(copyTimer.current)'));
check('UX-18 · .sr-only no CSS',
  css.includes('.sr-only{') && css.includes('clip:rect(0,0,0,0)'));

// UX-19 aria-current
check('UX-19 · MainNav com usePathname + aria-current',
  nav.includes('usePathname') && nav.includes('aria-current'));
check('UX-19 · step em assentos e ingressos',
  pageAssentos.includes('aria-current="step"') && pageIngressos.includes('aria-current="step"'));
check('UX-19 · step no checkout',
  pageCheckout.includes('aria-current="step"'));

console.log(failures === 0
  ? '\nSprint B aprovado (estrutural): todas as verificacoes PASS.'
  : '\nSprint B reprovado (estrutural): ' + failures + ' verificacao(oes) pendente(s).');
process.exit(failures === 0 ? 0 : 1);
