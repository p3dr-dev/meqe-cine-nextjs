import {assertSameOrigin, enforceAuthRateLimit, errorResponse, getRateLimitIdentity, jsonResponse, parseJsonBody} from '@/lib/server/security';
import {AppError} from '@/lib/server/errors';
import {hashPassword} from '@/lib/server/accounts';
import {completePasswordReset} from '@/lib/server/auth-tokens';

export const runtime = 'nodejs';

const INVALID_TOKEN_MESSAGE = 'Este link não está mais válido. Peça um novo.';

/** Conclusao do reset: politica+confirmacao validadas SEM consumir o token (RT-05/E5);
 *  token invalido/expirado/usado/convertido tem um unico texto generico 400. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, 4096);
    const value = (body ?? {}) as {token?: unknown; newPassword?: unknown; confirmation?: unknown};
    const token = typeof value.token === 'string' ? value.token : '';
    const newPassword = typeof value.newPassword === 'string' ? value.newPassword : '';
    const confirmation = typeof value.confirmation === 'string' ? value.confirmation : '';
    try {
      await enforceAuthRateLimit('reset-conclude:' + getRateLimitIdentity(request), 5);
    } catch {
      return errorResponse(new AppError(INVALID_TOKEN_MESSAGE, 'INVALID_TOKEN', 400));
    }
    if (newPassword.length < 8 || newPassword.length > 200) {
      return errorResponse(new AppError('A nova senha deve ter de 8 a 200 caracteres.', 'INVALID_REQUEST', 400));
    }
    if (newPassword !== confirmation) {
      return errorResponse(new AppError('As senhas não conferem.', 'INVALID_REQUEST', 400));
    }
    if (!token) {
      return errorResponse(new AppError(INVALID_TOKEN_MESSAGE, 'INVALID_TOKEN', 400));
    }
    const completed = await completePasswordReset(token, await hashPassword(newPassword));
    if (!completed) {
      return errorResponse(new AppError(INVALID_TOKEN_MESSAGE, 'INVALID_TOKEN', 400));
    }
    return jsonResponse({message: 'Senha redefinida. Entre com a nova senha.'});
  } catch (error) {
    return errorResponse(error);
  }
}
