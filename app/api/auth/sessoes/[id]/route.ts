import { revokeUserSessionById } from '@/lib/server/accounts';
import { assertSameOrigin, errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

/** Encerra uma sessão específica da conta logada (nunca a atual). */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    return jsonResponse(await revokeUserSessionById(request, id));
  } catch (error) {
    return errorResponse(error);
  }
}
