import assert from 'node:assert/strict';
import test from 'node:test';
import { ACCOUNT_CSV_HEADER, accountsToCsv, CSV_HEADER, csvCell, ordersToCsv, type CsvOrder } from '../lib/shared/csv';

test('csvCell: valores simples passam intactos', () => {
  assert.equal(csvCell('A1'), 'A1');
  assert.equal(csvCell(42), '42');
  assert.equal(csvCell(true), 'true');
});

test('csvCell: null e undefined viram campo vazio', () => {
  assert.equal(csvCell(null), '');
  assert.equal(csvCell(undefined), '');
});

test('csvCell: separador, aspas e quebra de linha são escapados', () => {
  assert.equal(csvCell('a;b'), '"a;b"');
  assert.equal(csvCell('diz "oi"'), '"diz ""oi"""');
  assert.equal(csvCell('linha1\nlinha2'), '"linha1\nlinha2"');
  assert.equal(csvCell('linha1\r\nlinha2'), '"linha1\r\nlinha2"');
});

test('csvCell: acentos são preservados', () => {
  assert.equal(csvCell('Sessão de demonstração'), 'Sessão de demonstração');
});

function pedido(overrides: Partial<CsvOrder> = {}): CsvOrder {
  return {
    id: 'pedido-1',
    status: 'held',
    title: 'Sessão de demonstração',
    startsAt: '2026-12-20T22:30:00.000Z',
    buyer: { name: 'Maria', phone: '14999999999', email: null },
    items: [{ seat: 'A1', type: 'full' }, { seat: 'A2', type: 'half' }],
    totalCents: 6000,
    expiresAt: '2026-12-20T22:45:00.000Z',
    ...overrides,
  };
}

test('ordersToCsv: BOM, cabeçalho e uma linha por pedido', () => {
  const result = ordersToCsv([pedido(), pedido({ id: 'pedido-2' })]);
  assert.equal(result.charAt(0), '\uFEFF');
  const lines = result.slice(1).split('\r\n');
  assert.equal(lines.length, 3);
  assert.equal(lines[0], CSV_HEADER.join(';'));
  assert.ok(lines[1].startsWith('pedido-1;held;'));
  assert.ok(lines[2].startsWith('pedido-2;'));
});

test('ordersToCsv: assentos formatados, e-mail nulo vazio e acentos intactos', () => {
  const lines = ordersToCsv([pedido()]).slice(1).split('\r\n');
  const cells = lines[1].split(';');
  assert.equal(cells[2], 'Sessão de demonstração');
  assert.equal(cells[6], '');
  assert.equal(cells[7], 'A1 (inteira) A2 (meia)');
});

test('ordersToCsv: nome com separador é citado sem quebrar colunas', () => {
  const lines = ordersToCsv([pedido({ buyer: { name: 'Silva; Souza', phone: '14', email: 'a@b.c' } })]).slice(1).split('\r\n');
  assert.ok(lines[1].includes('"Silva; Souza"'));
});

test('ordersToCsv: sem pedidos, só o cabeçalho', () => {
  const result = ordersToCsv([]);
  assert.equal(result, '\uFEFF' + CSV_HEADER.join(';'));
});

test('accountsToCsv: BOM, cabeçalho, papel legível, data e sessões por conta', () => {
  const result = accountsToCsv([
    { name: 'Maria Silva', email: 'maria@example.com', role: 'admin', createdAt: '2026-12-01T00:00:00.000Z', activeSessions: 2 },
    { name: 'João Souza', email: 'joao@example.com', role: 'customer', createdAt: '2026-12-02T00:00:00.000Z', activeSessions: 0 },
  ]);
  assert.equal(result.charAt(0), '\uFEFF');
  const lines = result.slice(1).split('\r\n');
  assert.equal(lines[0], ACCOUNT_CSV_HEADER.join(';'));
  assert.equal(lines[1], 'Maria Silva;maria@example.com;equipe;2026-12-01T00:00:00.000Z;2');
  assert.equal(lines[2], 'João Souza;joao@example.com;cliente;2026-12-02T00:00:00.000Z;0');
});

test('accountsToCsv: sem contas, só o cabeçalho', () => {
  assert.equal(accountsToCsv([]), '\uFEFF' + ACCOUNT_CSV_HEADER.join(';'));
});
