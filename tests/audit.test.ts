import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AUDIT_CSV_HEADER, auditActionLabel, auditToCsv, type CsvAuditEntry } from '../lib/shared/audit';

function entrada(overrides: Partial<CsvAuditEntry> = {}): CsvAuditEntry {
  return {
    createdAt: '2026-12-19T20:00:00.000Z',
    action: 'password-reset',
    actor: 'admin-token',
    targetName: 'Maria Silva',
    targetEmail: 'maria@example.com',
    ...overrides,
  };
}

test('auditoria: rótulo conhecido é traduzido e desconhecido passa intacto', () => {
  assert.equal(auditActionLabel('password-reset'), 'Redefinição de senha');
  assert.equal(auditActionLabel('acao-nova'), 'acao-nova');
});

test('auditoria: CSV com BOM, cabeçalho e uma linha por ação', () => {
  const result = auditToCsv([entrada(), entrada({ action: 'role-promoted' })]);
  assert.equal(result.charAt(0), '\uFEFF');
  const lines = result.slice(1).split('\r\n');
  assert.equal(lines.length, 3);
  assert.equal(lines[0], AUDIT_CSV_HEADER.join(';'));
  assert.ok(lines[1].startsWith('2026-12-19T20:00:00.000Z;Redefinição de senha;admin-token;'));
  assert.ok(lines[2].includes('Conta promovida a administrador'));
});

test('auditoria: campos com separador são escapados', () => {
  const lines = auditToCsv([entrada({ targetName: 'Silva; Souza' })]).slice(1).split('\r\n');
  assert.ok(lines[1].includes('"Silva; Souza"'));
});

test('auditoria: sem ações, só o cabeçalho', () => {
  assert.equal(auditToCsv([]), '\uFEFF' + AUDIT_CSV_HEADER.join(';'));
});
