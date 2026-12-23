import { clearUserSessionCookie, deleteOwnAccount } from '@/lib/server/accounts';
import { assertSameOrigin, enforceAuthRateLimit, errorResponse, getRateLimitIdentity, jsonResponse, parseJsonBody } from '@/lib/server/security';

export const runtime = 'nodejs';

/** Exclusão da própria conta (LGPD), confirmada com a senha atual. */
export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, 1_000);
    await enforceAuthRateLimit('exclusao:' + getRateLimitIdentity(request));
    await deleteOwnAccount(request, body);
    const response = jsonResponse({ deleted: true });
    response.headers.append('Set-Cookie', clearUserSessionCookie());
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
