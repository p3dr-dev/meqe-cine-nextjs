import { createAccount, createUserSessionCookie } from '@/lib/server/accounts';
import { assertSameOrigin, enforceAuthRateLimit, errorResponse, getRateLimitIdentity, jsonResponse, parseJsonBody } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, 4_000);
    await enforceAuthRateLimit('cadastro:' + getRateLimitIdentity(request));
    const user = await createAccount(body);
    const response = jsonResponse({ user }, 201);
    response.headers.append('Set-Cookie', await createUserSessionCookie(user));
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
