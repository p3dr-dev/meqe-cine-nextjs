import { updateProfile } from '@/lib/server/accounts';
import { assertSameOrigin, errorResponse, jsonResponse, parseJsonBody } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, 4_000);
    return jsonResponse({ user: await updateProfile(request, body) });
  } catch (error) {
    return errorResponse(error);
  }
}
