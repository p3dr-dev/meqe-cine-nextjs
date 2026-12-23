import 'server-only';

import { attachDatabasePool } from '@vercel/functions';
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import { DatabaseNotConfiguredError } from './errors';

const globalForPool = globalThis as typeof globalThis & { meqePgPool?: Pool };
let localPool: Pool | undefined;

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new DatabaseNotConfiguredError();

  if (!localPool) {
    const configuredMax = Number.parseInt(process.env.PGPOOL_MAX ?? '5', 10);
    const max = Number.isInteger(configuredMax) ? Math.min(Math.max(configuredMax, 1), 10) : 5;
    localPool = globalForPool.meqePgPool ?? new Pool({
      connectionString,
      max,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 10_000,
      statement_timeout: 10_000,
      query_timeout: 12_000,
    });
    localPool.on('error', () => {
      // Never log connection strings or query data.
      console.error('[database] An idle PostgreSQL connection failed.');
    });

    if (process.env.VERCEL) attachDatabasePool(localPool);
    if (process.env.NODE_ENV !== 'production') globalForPool.meqePgPool = localPool;
  }

  return localPool;
}

export async function query<Row extends QueryResultRow = QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<QueryResult<Row>> {
  return getPool().query<Row>(text, values);
}

export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  let releaseError: Error | undefined;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      releaseError = rollbackError instanceof Error ? rollbackError : new Error('PostgreSQL rollback failed.');
    }
    throw error;
  } finally {
    client.release(releaseError);
  }
}
