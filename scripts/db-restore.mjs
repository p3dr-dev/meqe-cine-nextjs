import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { withDatabase } from './db-helper.mjs';
import { realignSequences } from './restore-sequences.mjs';
import { quoteIdentifier, validateDumpStructure, verifyDumpChecksum } from './db-dump-integrity.mjs';

// B3: recusa dumps enormes antes de ler o JSON inteiro (mitigacao de operador local confiavel).
const MAX_DUMP_BYTES = 256 * 1024 * 1024;

const input = process.argv[2];
if (!input) {
  console.error('Uso: npm run db:restore -- backups/meqe-cine-<data>.json');
  process.exit(1);
}

const dumpPath = resolve(input);
const dumpStat = await stat(dumpPath);
if (dumpStat.size > MAX_DUMP_BYTES) {
  console.error('Dump maior que o limite de 256 MiB (' + dumpStat.size + ' bytes); recusando ler o arquivo inteiro.');
  process.exit(1);
}

const dump = JSON.parse(await readFile(dumpPath, 'utf8'));
if (dump.formato !== 1 || !dump.tabelas) {
  console.error('Arquivo de backup inválido.');
  process.exit(1);
}

// B2: estrutura/allowlist antes de qualquer SQL; checksum antes do TRUNCATE.
const structureErrors = validateDumpStructure(dump);
if (structureErrors.length) {
  console.error('Dump recusado (validacao estrutural):\n- ' + structureErrors.join('\n- '));
  process.exit(1);
}
const checksum = verifyDumpChecksum(dump);
if (checksum.present && !checksum.ok) {
  console.error('Dump recusado: checksum SHA256 diverge do conteudo (' + checksum.reason + '). Nenhuma escrita foi feita.');
  process.exit(1);
}
const legacyAllowed = process.env.MEQE_ALLOW_LEGACY_DUMP === '1' && process.env.MEQE_REQUIRE_CHECKSUM !== '1';
if (!checksum.present && !legacyAllowed) {
  console.error('Dump recusado: sem checksum interno (obrigatorio no restore desde B1/B2). Dump legado formato 1 antigo so restaura com MEQE_ALLOW_LEGACY_DUMP=1 explicito do operador (e sem MEQE_REQUIRE_CHECKSUM=1, que tem precedencia e recusa), ciente do risco.');
  process.exit(1);
}
if (!checksum.present) {
  console.warn('Aviso: MEQE_ALLOW_LEGACY_DUMP=1 - dump legado sem checksum interno; integridade nao verificavel por dentro.');
}

// B2: guarda do banco vivo local - restore nele exige confirmacao explicita do operador (e backup previo, ver BACKUP-POLICY.md).
try {
  const targetPort = new URL(process.env.DATABASE_URL).port;
  if (targetPort === '54328' && process.env.MEQE_ALLOW_LIVE_RESTORE !== '1') {
    console.error('Alvo e o PGlite vivo local (:54328). Recusando sem MEQE_ALLOW_LIVE_RESTORE=1 (faca backup fresco antes; ensaios usam banco isolado).');
    process.exit(1);
  }
} catch (error) {
  if (String(error?.message || '').includes('DATABASE_URL')) throw error;
  console.error('DATABASE_URL invalida: ' + error.message);
  process.exit(1);
}

await withDatabase(async (db) => {
  const names = Object.keys(dump.tabelas);
  // B2: tabelas/colunas do JSON conferem com o schema REAL do destino (somente leitura, antes do BEGIN).
  const schemaResult = await db.query(
    "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'",
  );
  const schema = {};
  for (const { table_name, column_name } of schemaResult.rows) {
    (schema[table_name] ??= new Set()).add(column_name);
  }
  for (const name of names) {
    if (!schema[name]) throw new Error('Tabela do dump nao existe no destino: ' + name);
    for (const column of dump.tabelas[name].colunas) {
      if (!schema[name].has(column)) throw new Error('Coluna do dump nao existe em ' + name + ': ' + column);
    }
  }
  const totalLines = names.reduce((sum, name) => sum + dump.tabelas[name].linhas.length, 0);
  console.log('Conferencia pre-TRUNCATE: ' + names.length + ' tabelas, ' + totalLines + ' linhas; checksum ' + (checksum.present ? 'OK' : 'ausente (legado)'));
  await db.query('BEGIN');
  try {
    // Desativa FKs durante a carga: as linhas vêm de um estado consistente.
    await db.query("SET LOCAL session_replication_role = 'replica'");
    await db.query('TRUNCATE TABLE ' + names.map(quoteIdentifier).join(', ') + ' RESTART IDENTITY CASCADE');
    for (const name of names) {
      const { colunas, linhas } = dump.tabelas[name];
      const columns = colunas.map(quoteIdentifier).join(', ');
      for (const row of linhas) {
        const values = colunas.map((column) => row[column]);
        const params = colunas.map((_, index) => '$' + (index + 1)).join(', ');
        await db.query('INSERT INTO ' + quoteIdentifier(name) + ' (' + columns + ') VALUES (' + params + ')', values);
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
