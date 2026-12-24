#!/usr/bin/env node
// Aceite executavel do Sprint C (estados nao cobertos) - GAPs devem FAIL ate o Frontend aplicar sob ordem do CEO.
// Cobertos devem PASS. Uso: node company/design/check-sprint-c.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
function read(rel) { return readFileSync(join(root, rel), 'utf8'); }
const schedule = read('components/SessionSchedule.tsx');
const seats = read('components/SeatPicker.tsx');
const tickets = read('components/TicketChooser.tsx');
const order = read('components/OrderStatus.tsx');
const myres = read('components/MyReservations.tsx');
const pageLoading = read('components/PageLoading.tsx');
const notfound = read('app/not-found.tsx');
const pageCheckout = read(join('app', 'sessao', '[id]', 'checkout', 'page.tsx'));
const pageIngressos = read(join('app', 'sessao', '[id]', 'ingressos', 'page.tsx'));

let failures = 0;
const failedLabels = [];
function check(label, ok) {
  console.log((ok ? 'PASS' : 'FAIL') + ' · ' + label);
  if (!ok) { failures += 1; failedLabels.push(label); }
}
function sliceAround(text, needle, before, after) {
  const i = text.indexOf(needle);
  return i < 0 ? '' : text.slice(Math.max(0, i - before), i + after);
}

// Cobertos (devem PASS)
check('COBERTO · SessionSchedule loading role=status', schedule.includes('Carregando sessões') && schedule.includes('role="status"'));
check('COBERTO · SessionSchedule erro com retry (UX-09)', schedule.includes('temporariamente indisponível') && schedule.includes('Tentar novamente'));
check('COBERTO · SeatPicker loading do mapa', seats.includes('Carregando mapa da sala'));
check('COBERTO · TicketChooser loading de disponibilidade', tickets.includes('Conferindo a disponibilidade'));
check('COBERTO · OrderStatus loading da reserva', order.includes('Carregando a reserva'));
check('COBERTO · PageLoading role=status', pageLoading.includes('role="status"'));
check('COBERTO · not-found com titulo e CTAs', notfound.includes('Ver programação') && notfound.includes('Minhas reservas'));

// Gaps Sprint C (devem FAIL ate a correcao)
const vazio = sliceAround(schedule, 'Não há sessões futuras', 120, 220);
check('UX-20 · vazio da programação com role=status', vazio.includes('role="status"'));
check('UX-20 · vazio da programação com retry', sliceAround(schedule, 'Não há sessões futuras', 0, 400).includes('Tentar novamente'));
const seatErr = sliceAround(seats, '<p className="error" role="alert">', 0, 700);
check('UX-21 · erro do mapa com recuperação (retry/saída)', seatErr.includes('Tentar novamente') || seatErr.includes('Ver programação'));
check('UX-22 · fallback checkout usa PageLoading', pageCheckout.includes('PageLoading'));
check('UX-22 · fallback ingressos usa PageLoading', pageIngressos.includes('PageLoading'));
const myErr = sliceAround(myres, '{accountError &&', 0, 900);
check('UX-23 · erro de reservas com retry no entorno do alerta', myErr.includes('Tentar novamente'));

console.log(failures === 0
  ? '\nSprint C estranho: nenhum gap (revisar specs).'
  : '\nSprint C aberto: ' + failures + ' verificacao(oes) FAIL = gaps por aplicar: ' + failedLabels.join(' | '));
process.exit(failures === 0 ? 0 : 1);
