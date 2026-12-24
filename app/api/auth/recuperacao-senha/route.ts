import {assertSameOrigin, enforceAuthRateLimit, errorResponse, getRateLimitIdentity, hmacRateLimitIdentity, jsonResponse, parseJsonBody} from '@/lib/server/security';
import {processPasswordResetDummy, processPasswordResetRequest} from '@/lib/server/auth-tokens';
import {normalizeEmail} from '@/lib/shared/auth-tokens';

export const runtime = 'nodejs';

const GENERIC_MESSAGE = 'Se o e-mail estiver cadastrado, enviamos as instruções.';

/** Pedido publico de recuperacao (RT anti-oraculo): sem lookup no caminho da resposta;
 *  enfileira o job do worker (pos-resposta) e devolve sempre o mesmo 200 generico.
 *  Excecoes fora do oraculo: 403 origem e 400 corpo nao-JSON (padrao existente). */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
  } catch (error) {
    return errorResponse(error);
  }
  let body: unknown;
  try {
    body = await parseJsonBody(request, 4096);
  } catch (error) {
    return errorResponse(error);
  }
  const email = normalizeEmail((body as {email?: unknown} | null)?.email);
  let limited = false;
  try {
    await enforceAuthRateLimit('reset-origin:' + getRateLimitIdentity(request), 5);
    await enforceAuthRateLimit('reset-email:' + hmacRateLimitIdentity('reset-email', email), 3);
  } catch {
    limited = true;
  }
  setImmediate(() => {
    void (limited ? processPasswordResetDummy() : processPasswordResetRequest(email)).catch(() => {
      console.error('[recuperacao] Falha ao processar pedido de recuperacao.');
    });
  });
  return jsonResponse({message: GENERIC_MESSAGE});
}
