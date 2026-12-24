import { growthEventIsTest, type GrowthEvent } from '@/lib/shared/growth-events';
import { query, withTransaction } from './db';

export const INSERT_GROWTH_EVENT_SQL = `INSERT INTO cinema_growth_events (name, path, props, is_test) VALUES ($1, $2, $3::jsonb, $4)`;
export const DELETE_OLD_GROWTH_EVENTS_SQL = `DELETE FROM cinema_growth_events WHERE created_at < NOW() - INTERVAL '90 days'`;

export const GROWTH_EVENT_RATE_LIMIT_PER_WINDOW = 60;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1_000;

/** Grava o evento ja reconstruido pelo validador e purga >90d na mesma transacao (RF-5).
 *  O IP nunca chega aqui: so o hash HMAC entra na tabela de rate limit separada (RF-2). */
export async function storeGrowthEvent(event: GrowthEvent): Promise<void> {
  const isTest = growthEventIsTest(process.env.NODE_ENV, process.env.MEQE_EVENTS_IS_TEST);
  await withTransaction(async (client) => {
    await client.query(INSERT_GROWTH_EVENT_SQL, [event.name, event.path, JSON.stringify(event.props), isTest]);
    await client.query(DELETE_OLD_GROWTH_EVENTS_SQL);
  });
}

/** 60 eventos/15min por hash HMAC da origem (GT-SEC-01 condicao 6); linhas >24h somem na contagem. */
export async function consumeGrowthEventQuota(identityHash: string): Promise<boolean> {
  const windowStart = new Date(Math.floor(Date.now() / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS).toISOString();
  const result = await query<{ event_count: number }>(
    `INSERT INTO cinema_growth_event_rate_limits (ip_hash, window_start, event_count)
     VALUES ($1, $2, 1)
     ON CONFLICT (ip_hash, window_start) DO UPDATE
       SET event_count = cinema_growth_event_rate_limits.event_count + EXCLUDED.event_count
     RETURNING event_count`,
    [identityHash, windowStart],
  );
  await query(
    `DELETE FROM cinema_growth_event_rate_limits
     WHERE window_start < NOW() - INTERVAL '24 hours'`,
  );
  return result.rows[0].event_count <= GROWTH_EVENT_RATE_LIMIT_PER_WINDOW;
}
