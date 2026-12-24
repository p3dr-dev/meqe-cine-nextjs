import {assertSameOrigin, enforceAuthRateLimit, errorResponse, getRateLimitIdentity, jsonResponse, parseJsonBody} from '@/lib/server/security';
import {AppError} from '@/lib/server/errors';
import {completeEmailVerification} from '@/lib/server/auth-tokens';

export const runtime = 'nodejs';

const INVALID_TOKEN_MESSAGE = 'Este link não está mais válido. Peça um novo.';

/** Conclusao da verificacao de e-mail por token de finalidade propria (CA-2/CA-5): sucesso so marca o selo. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, 4096);
    const token = typeof (body as {token?: unknown} | null)?.token === 'string' ? (body as {token: string}).token : '';
    try {
      await enforceAuthRateLimit('verify-origin:' + getRateLimitIdentity(request), 5);
    } catch {
      return errorResponse(new AppError(INVALID_TOKEN_MESSAGE, 'INVALID_TOKEN', 400));
    }
    if (!token) {
      return errorResponse(new AppError(INVALID_TOKEN_MESSAGE, 'INVALID_TOKEN', 400));
    }
    const completed = await completeEmailVerification(token);
    if (!completed) {
      return errorResponse(new AppError(INVALID_TOKEN_MESSAGE, 'INVALID_TOKEN', 400));
    }
    return jsonResponse({message: 'E-mail verificado.'});
  } catch (error) {
    return errorResponse(error);
  }
}
