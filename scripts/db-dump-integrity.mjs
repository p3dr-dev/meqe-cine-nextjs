#!/usr/bin/env node
// Integridade e validacao estrutural de dumps (DevOps/SRE; achados B1/B2/B3 da Seguranca).
// O checksum e SHA-256 do payload canonico (formato+criadoEm+tabelas, tabelas ordenadas e
// linhas remontadas na ordem das colunas): detecta adulteracao acidental ou sem re-selagem.
// NAO e HMAC nem criptografia: quem pode ler o dump pode recalcular o checksum. Sigilo do
// dump (criptografia) depende de decisao de gestao de chave do CEO/Pedro - ver BACKUP-POLICY.md.
import { createHash, timingSafeEqual } from 'node:crypto';

// B2: allowlist de tabelas do dump (schema do Meqe Cine e so cinema_*).
export const TABLE_ALLOWLIST = /^cinema_[a-z0-9_]+$/;
export const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;

export function quoteIdentifier(identifier) {
  return '"' + String(identifier).replace(/"/g, '""') + '"';
}

export function canonicalDump(dump) {
  const tabelas = {};
  for (const name of Object.keys(dump.tabelas).sort()) {
    const table = dump.tabelas[name];
    tabelas[name] = {
      colunas: [...table.colunas],
      linhas: table.linhas.map((row) => {
        const canonicalRow = {};
        for (const column of table.colunas) canonicalRow[column] = row[column] ?? null;
        return canonicalRow;
      }),
    };
  }
  return { formato: dump.formato, criadoEm: dump.criadoEm, tabelas };
}

export function computeDumpChecksum(dump) {
  return createHash('sha256').update(JSON.stringify(canonicalDump(dump)), 'utf8').digest('hex');
}

export function verifyDumpChecksum(dump) {
  if (!dump.checksum || typeof dump.checksum !== 'object') return { present: false, ok: false };
  const expected = String(dump.checksum.valor ?? '').toLowerCase();
  if (dump.checksum.algoritmo !== 'sha256' || !/^[0-9a-f]{64}$/.test(expected)) {
    return { present: true, ok: false, reason: 'checksum-algoritmo-ou-formato-invalido' };
  }
  const computed = computeDumpChecksum(dump);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(computed, 'hex');
  const ok = a.length === b.length && timingSafeEqual(a, b);
  return { present: true, ok, computed, reason: ok ? undefined : 'checksum-diverge-do-conteudo' };
}

// Validacao estrutural pre-BD (B2): formato, allowlist, identificadores, linhas x colunas.
export function validateDumpStructure(dump) {
  const errors = [];
  if (!dump || typeof dump !== 'object' || Array.isArray(dump)) return ['dump nao e objeto'];
  if (dump.formato !== 1) errors.push('formato !== 1');
  if (typeof dump.criadoEm !== 'string' || Number.isNaN(Date.parse(dump.criadoEm))) errors.push('criadoEm invalido');
  if (!dump.tabelas || typeof dump.tabelas !== 'object' || Array.isArray(dump.tabelas)) {
    errors.push('tabelas invalido');
    return errors;
  }
  const names = Object.keys(dump.tabelas);
  if (!names.length) errors.push('tabelas vazio');
  for (const name of names) {
    if (!TABLE_ALLOWLIST.test(name)) errors.push('tabela fora da allowlist cinema_*: ' + name);
    const table = dump.tabelas[name];
    if (!table || typeof table !== 'object') { errors.push('tabela invalida: ' + name); continue; }
    const { colunas, linhas } = table;
    if (!Array.isArray(colunas) || !colunas.length) { errors.push('colunas invalido em ' + name); continue; }
    if (new Set(colunas).size !== colunas.length) errors.push('colunas duplicadas em ' + name);
    for (const column of colunas) {
      if (typeof column !== 'string' || !IDENTIFIER.test(column)) errors.push('coluna invalida em ' + name + ': ' + column);
    }
    if (!Array.isArray(linhas)) { errors.push('linhas invalido em ' + name); continue; }
    const expectedKeys = [...colunas].sort().join(',');
    for (let i = 0; i < linhas.length; i += 1) {
      const row = linhas[i];
      if (!row || typeof row !== 'object' || Array.isArray(row)) { errors.push('linha nao-objeto em ' + name + ' #' + i); break; }
      if (Object.keys(row).sort().join(',') !== expectedKeys) {
        errors.push('linha com chaves != colunas em ' + name + ' #' + i);
        break;
      }
    }
  }
  return errors;
}