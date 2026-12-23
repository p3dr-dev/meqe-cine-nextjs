import { createUserSessionCookie, loginAccount } from '@/lib/server/accounts';
import { assertSameOrigin, enforceAuthRateLimit, errorResponse, getRateLimitIdentity, jsonResponse, parseJsonBody } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, 4_000);
    await enforceAuthRateLimit('conta:' + getRateLimitIdentity(request));
    const user = await loginAccount(body);
    const response = jsonResponse({ user });
    response.headers.append('Set-Cookie', await createUserSessionCookie(user));
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
