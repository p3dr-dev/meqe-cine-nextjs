import { growthEventIsTest, type GrowthEvent } from '@/lib/shared/growth-events';
import { query, withTransaction } from './db';

export const INSERT_GROWTH_EVENT_SQL = `INSERT INTO cinema_growth_events (name, path, props, is_test) VALUES ($1, $2, $3::jsonb, $4)`;
export const DELETE_OLD_GROWTH_EVENTS_SQL = `DELETE FROM cinema_growth_events WHERE created_at < NOW() - INTERVAL '90 days'`;
export const CONSUME_GROWTH_EVENT_QUOTA_SQL = `INSERT INTO cinema_growth_event_rate_limits (ip_hash, window_start, event_count) VALUES ($1, $2, 1) ON CONFLICT (ip_hash, window_start) DO UPDATE SET event_count = cinema_growth_event_rate_limits.event_count + EXCLUDED.event_count RETURNING event_count`;
export const DELETE_OLD_GROWTH_EVENT_QUOTA_SQL = `DELETE FROM cinema_growth_event_rate_limits WHERE window_start < NOW() - INTERVAL '24 hours'`;

export const GROWTH_EVENT_RATE_LIMIT_PER_WINDOW = 60;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1_000;

class GrowthQuotaExceededError extends Error {}

/** Grava o evento validado respeitando a quota de 60/15min por hash HMAC (GT-SEC-01 #6) NA MESMA
 *  transacao: upsert da quota + insert + purges (>90d eventos, >24h baldes) commitam juntos;
 *  excedente faz rollback total (nem o incremento nem o evento persistem) e devolve false.
 *  Assim o contador espelha gravados na janela e invalidas/falhas nao queimam quota (EV-RL).
 *  O IP nunca chega aqui: so o hash entra na tabela separada (RF-2). */
export async function storeGrowthEventWithQuota(identityHash: string, event: GrowthEvent): Promise<boolean> {
  const isTest = growthEventIsTest(process.env.NODE_ENV, process.env.MEQE_EVENTS_IS_TEST);
  const windowStart = new Date(Math.floor(Date.now() / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS).toISOString();
  try {
    await withTransaction(async (client) => {
      const quota = await client.query<{ event_count: number }>(CONSUME_GROWTH_EVENT_QUOTA_SQL, [identityHash, windowStart]);
      if (quota.rows[0].event_count > GROWTH_EVENT_RATE_LIMIT_PER_WINDOW) throw new GrowthQuotaExceededError();
      await client.query(INSERT_GROWTH_EVENT_SQL, [event.name, event.path, JSON.stringify(event.props), isTest]);
      await client.query(DELETE_OLD_GROWTH_EVENTS_SQL);
      await client.query(DELETE_OLD_GROWTH_EVENT_QUOTA_SQL);
    });
    return true;
  } catch (error) {
    if (error instanceof GrowthQuotaExceededError) return false;
    throw error;
  }
}

/** Mantido para leitura/testes do upsert isolado; o caminho quente e storeGrowthEventWithQuota. */
export async function consumeGrowthEventQuota(identityHash: string): Promise<boolean> {
  const windowStart = new Date(Math.floor(Date.now() / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS).toISOString();
  const result = await query<{ event_count: number }>(CONSUME_GROWTH_EVENT_QUOTA_SQL, [identityHash, windowStart]);
  await query(DELETE_OLD_GROWTH_EVENT_QUOTA_SQL);
  return result.rows[0].event_count <= GROWTH_EVENT_RATE_LIMIT_PER_WINDOW;
}
