import { spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { withDatabase } from './db-helper.mjs';
import { computeDumpChecksum } from './db-dump-integrity.mjs';

const dump = await withDatabase(async (db) => {
  // Snapshot consistente: todas as tabelas são lidas no mesmo instante lógico.
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  try {
    const tables = await db.query(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
    );
    const result = { formato: 1, criadoEm: new Date().toISOString(), tabelas: {} };
    for (const { tablename } of tables.rows) {
      const data = await db.query('SELECT * FROM "' + tablename + '"');
      result.tabelas[tablename] = {
        colunas: data.fields.map((field) => field.name),
        linhas: data.rows,
      };
    }
    await db.query('COMMIT');
    return result;
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {});
    throw error;
  }
});

// B1: checksum de integridade sobre o payload canonico (sem criptografia - chave e decisao do CEO/Pedro).
dump.checksum = { algoritmo: 'sha256', valor: computeDumpChecksum(dump) };

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const directory = resolve('backups');
await mkdir(directory, { recursive: true });
const file = resolve(directory, 'meqe-cine-' + stamp + '.json');
await writeFile(file, JSON.stringify(dump), { mode: 0o600 });

// B1 (mitigacao minima no Windows): restringe a ACL do arquivo ao usuario de operacao (best-effort, nao falha o backup).
if (process.platform === 'win32' && process.env.USERNAME) {
  const acl = spawnSync('icacls', [file, '/inheritance:r', '/grant:r', process.env.USERNAME + ':F'], { encoding: 'utf8' });
  if (acl.status !== 0) console.warn('Aviso: nao consegui restringir a ACL do dump (icacls exit ' + acl.status + '): ' + String(acl.stderr || '').trim().slice(0, 200));
}

const resumo = Object.entries(dump.tabelas).map(([name, table]) => name + '=' + table.linhas.length).join(', ');
console.log('Backup salvo em ' + file);
console.log('Checksum SHA256: ' + dump.checksum.valor);
console.log('Tabelas: ' + resumo);
