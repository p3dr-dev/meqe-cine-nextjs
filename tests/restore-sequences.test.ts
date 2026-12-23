import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { realignSequences } from '../scripts/restore-sequences.mjs';

test('restore: realinha sequências após carga com ids explícitos', async () => {
  const db = new PGlite();
  try {
    await db.query('CREATE TABLE exemplo (id BIGSERIAL PRIMARY KEY, nome TEXT)');
    // Estado deixado por TRUNCATE ... RESTART IDENTITY + INSERTs com id explícito:
    // a sequência continua no início enquanto as linhas existem com ids 1 e 2.
    await db.query("INSERT INTO exemplo (id, nome) VALUES (1, 'a'), (2, 'b')");
    await assert.rejects(db.query("INSERT INTO exemplo (nome) VALUES ('c')"), /duplicate key/);

    const realigned = await realignSequences(db);
    const inserted = await db.query<{ id: unknown }>("INSERT INTO exemplo (nome) VALUES ('c') RETURNING id");
    assert.ok(realigned >= 1);
    assert.equal(String(inserted.rows[0].id), '3');
  } finally {
    await db.close();
  }
});

test('restore: tabela vazia recomeça do primeiro id', async () => {
  const db = new PGlite();
  try {
    await db.query('CREATE TABLE vazia (id SERIAL PRIMARY KEY)');
    await db.query('TRUNCATE vazia RESTART IDENTITY');
    await realignSequences(db);
    const inserted = await db.query<{ id: unknown }>('INSERT INTO vazia DEFAULT VALUES RETURNING id');
    assert.equal(String(inserted.rows[0].id), '1');
  } finally {
    await db.close();
  }
});
