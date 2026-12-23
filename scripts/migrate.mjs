import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import nextEnv from '@next/env';
import pg from 'pg';

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const { Pool } = pg;
const connectionString = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;

if (!connectionString) {
  console.error('MIGRATION_DATABASE_URL or DATABASE_URL is required to run database migrations.');
  process.exit(1);
}

const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 5_000 });
const client = await pool.connect();
const directory = resolve(dirname(fileURLToPath(import.meta.url)), '../database/migrations');

try {
  await client.query('SELECT pg_advisory_lock($1)', [792715092]);
  await client.query(`
    CREATE TABLE IF NOT EXISTS cinema_schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const appliedResult = await client.query('SELECT name FROM cinema_schema_migrations');
  const applied = new Set(appliedResult.rows.map((row) => row.name));
  const files = (await readdir(directory)).filter((name) => name.endsWith('.sql')).sort();

  for (const name of files) {
    if (applied.has(name)) continue;
    const sql = await readFile(resolve(directory, name), 'utf8');
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO cinema_schema_migrations (name) VALUES ($1)', [name]);
      await client.query('COMMIT');
      console.log(`Applied ${name}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  }

  console.log('Database migrations are up to date.');
} catch {
  console.error('Database migration failed. Check the database connection and SQL migration files.');
  process.exitCode = 1;
} finally {
  try {
    await client.query('SELECT pg_advisory_unlock($1)', [792715092]);
  } catch {
    // The connection may already be unavailable.
  }
  client.release();
  await pool.end();
}
