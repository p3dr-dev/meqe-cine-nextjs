import { clearUserSessionCookie, revokeUserSession } from '@/lib/server/accounts';
import { assertSameOrigin, errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await revokeUserSession(request);
    const response = jsonResponse({ user: null });
    response.headers.append('Set-Cookie', clearUserSessionCookie());
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
