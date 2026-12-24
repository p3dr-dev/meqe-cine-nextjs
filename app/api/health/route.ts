import { query } from '@/lib/server/db';
import { buildHealthPayload, healthHttpStatus } from '@/lib/shared/health';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DB_TIMEOUT_MS = 2_000;

async function databaseOk(): Promise<boolean> {
  try {
    await Promise.race([
      query('SELECT 1'),
      new Promise<never>((_resolve, reject) => {
        setTimeout(() => reject(new Error('health database timeout')), DB_TIMEOUT_MS);
      }),
    ]);
    return true;
  } catch {
    // Contrato A: nunca expor erro, URL do banco ou stack neste endpoint.
    return false;
  }
}

/** GET /api/health: leve, sem autenticacao e sem dados internos (Contrato A do CTO). */
export async function GET() {
  const ok = await databaseOk();
  return Response.json(buildHealthPayload(ok), {
    status: healthHttpStatus(ok),
    headers: { 'Cache-Control': 'no-store' },
  });
}
