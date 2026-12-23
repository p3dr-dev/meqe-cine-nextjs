import { getUserFromRequest, requireAdmin, revokeAccountSessions } from '@/lib/server/accounts';
import { AppError } from '@/lib/server/errors';
import { assertSameOrigin, errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

/** Encerra todas as sessões de uma conta; exige admin e registra a ação na auditoria. */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const authMethod = await requireAdmin(request);
    if (authMethod !== 'bearer') assertSameOrigin(request);
    const actor = (await getUserFromRequest(request).catch(() => null))?.id ?? 'admin-token';
    const { id } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      throw new AppError('Conta não encontrada.', 'ACCOUNT_NOT_FOUND', 404);
    }
    return jsonResponse(await revokeAccountSessions(actor, id));
  } catch (error) {
    return errorResponse(error);
  }
}
