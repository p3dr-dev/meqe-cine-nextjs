import { listUserSessions, revokeOtherUserSessions } from '@/lib/server/accounts';
import { assertSameOrigin, errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

/** Sessões ativas da conta logada. */
export async function GET(request: Request) {
  try {
    return jsonResponse(await listUserSessions(request));
  } catch (error) {
    return errorResponse(error);
  }
}

/** Encerra as outras sessões da conta (mantém a atual). */
export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    return jsonResponse(await revokeOtherUserSessions(request));
  } catch (error) {
    return errorResponse(error);
  }
}
