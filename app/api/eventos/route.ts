import { validateGrowthEvent, GROWTH_EVENT_MAX_BODY_BYTES } from '@/lib/shared/growth-events';
import { storeGrowthEventWithQuota } from '@/lib/server/growth-events';
import { assertSameOrigin, getRateLimitIdentity } from '@/lib/server/security';

export const runtime = 'nodejs';

function noContent(): Response {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

async function readLimitedBody(request: Request): Promise<string | null> {
  const contentLength = request.headers.get('content-length');
  if (contentLength !== null && (!/^\d+$/.test(contentLength) || Number(contentLength) > GROWTH_EVENT_MAX_BODY_BYTES)) {
    return null;
  }
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > GROWTH_EVENT_MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** POST /api/eventos: funil anonimo first-party (RF-1..RF-5). Responde 204 SEMPRE (decisao do CEO):
 *  origem errada, DNT, rate limit, corpo invalido/grande ou falha interna apenas descartam o evento;
 *  o corpo recebido nunca e logado e nenhum cookie e lido ou emitido. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (request.headers.get('dnt') === '1') return noContent();
    const text = await readLimitedBody(request);
    if (text === null) return noContent();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      return noContent();
    }
    const event = validateGrowthEvent(parsed);
    if (!event) return noContent();
    // Quota so apos validar: invalidas/oversize nao queimam o balde; excedente descarta no 204.
    const identity = getRateLimitIdentity(request);
    await storeGrowthEventWithQuota(identity, event);
  } catch {
    console.error('[eventos] Falha interna ao registrar evento anonimo.');
  }
  return noContent();
}
