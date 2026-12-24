/** Payload puro de GET /api/health (Contrato A, company/architecture/CONTRACTS.md). */

export interface HealthPayload {
  status: 'ok' | 'degraded';
  db: 'ok' | 'down';
  time: string;
}

export function buildHealthPayload(dbOk: boolean, now: Date = new Date()): HealthPayload {
  return dbOk
    ? { status: 'ok', db: 'ok', time: now.toISOString() }
    : { status: 'degraded', db: 'down', time: now.toISOString() };
}

export function healthHttpStatus(dbOk: boolean): 200 | 503 {
  return dbOk ? 200 : 503;
}
