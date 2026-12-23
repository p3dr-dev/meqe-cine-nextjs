import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { withDatabase } from './db-helper.mjs';
import { realignSequences } from './restore-sequences.mjs';

const input = process.argv[2];
if (!input) {
  console.error('Uso: npm run db:restore -- backups/meqe-cine-<data>.json');
  process.exit(1);
}

const dump = JSON.parse(await readFile(resolve(input), 'utf8'));
if (dump.formato !== 1 || !dump.tabelas) {
  console.error('Arquivo de backup inválido.');
  process.exit(1);
}

await withDatabase(async (db) => {
  const names = Object.keys(dump.tabelas);
  await db.query('BEGIN');
  try {
    // Desativa FKs durante a carga: as linhas vêm de um estado consistente.
    await db.query("SET LOCAL session_replication_role = 'replica'");
    await db.query('TRUNCATE TABLE ' + names.map((name) => '"' + name + '"').join(', ') + ' RESTART IDENTITY CASCADE');
    for (const name of names) {
      const { colunas, linhas } = dump.tabelas[name];
      const columns = colunas.map((column) => '"' + column + '"').join(', ');
      for (const row of linhas) {
        const values = colunas.map((column) => row[column]);
        const params = colunas.map((_, index) => '$' + (index + 1)).join(', ');
        await db.query('INSERT INTO "' + name + '" (' + columns + ') VALUES (' + params + ')', values);
      }
    }
    // As linhas foram inseridas com ids explícitos: realinha as sequências para que
    // os próximos INSERTs (ex.: auditoria) não colidam com ids restaurados.
    const realigned = await realignSequences(db);
    await db.query('COMMIT');
    console.log(
      'Backup de ' + dump.criadoEm + ' restaurado em ' + names.length +
      ' tabelas, ' + realigned + ' sequências realinhadas.',
    );
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
});
