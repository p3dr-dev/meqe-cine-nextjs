import { changePassword } from '@/lib/server/accounts';
import { assertSameOrigin, enforceAuthRateLimit, errorResponse, getRateLimitIdentity, jsonResponse, parseJsonBody } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, 4_000);
    await enforceAuthRateLimit('senha:' + getRateLimitIdentity(request));
    return jsonResponse(await changePassword(request, body));
  } catch (error) {
    return errorResponse(error);
  }
}
