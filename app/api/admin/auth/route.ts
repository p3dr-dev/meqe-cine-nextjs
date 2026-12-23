import {
  assertSameOrigin,
  clearAdminSessionCookie,
  createAdminSessionCookie,
  enforceAuthRateLimit,
  errorResponse,
  getRateLimitIdentity,
  jsonResponse,
  parseJsonBody,
  revokeAdminSession,
  verifyAdminCredentials,
  } from '@/lib/server/security';
import { requireAdmin, revokeUserSession } from '@/lib/server/accounts';
import { AppError } from '@/lib/server/errors';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return jsonResponse({ authenticated: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, 2_000);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new AppError('Credencial administrativa inválida.', 'INVALID_REQUEST', 400);
    }
    const value = body as Record<string, unknown>;
    await enforceAuthRateLimit('admin:' + getRateLimitIdentity(request));
    verifyAdminCredentials(value.token);

    const response = jsonResponse({ authenticated: true });
    response.headers.append('Set-Cookie', await createAdminSessionCookie());
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    await revokeAdminSession(request);
    await revokeUserSession(request);
    const response = jsonResponse({ authenticated: false });
    response.headers.append('Set-Cookie', clearAdminSessionCookie());
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
