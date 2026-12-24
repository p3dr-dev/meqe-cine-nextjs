import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { withDatabase } from './db-helper.mjs';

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

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const directory = resolve('backups');
await mkdir(directory, { recursive: true });
const file = resolve(directory, 'meqe-cine-' + stamp + '.json');
await writeFile(file, JSON.stringify(dump));

const resumo = Object.entries(dump.tabelas).map(([name, table]) => name + '=' + table.linhas.length).join(', ');
console.log('Backup salvo em ' + file);
console.log('Tabelas: ' + resumo);
