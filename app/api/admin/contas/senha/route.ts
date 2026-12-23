import { getUserFromRequest, requireAdmin, resetAccountPassword } from '@/lib/server/accounts';
import { assertSameOrigin, errorResponse, jsonResponse, parseJsonBody } from '@/lib/server/security';

export const runtime = 'nodejs';

/** A equipe redefine a senha de uma conta; a ação fica registrada na auditoria. */
export async function POST(request: Request) {
  try {
    const authMethod = await requireAdmin(request);
    if (authMethod !== 'bearer') assertSameOrigin(request);
    const actor = (await getUserFromRequest(request).catch(() => null))?.id ?? 'admin-token';
    const body = await parseJsonBody(request, 4_000);
    return jsonResponse(await resetAccountPassword(actor, body));
  } catch (error) {
    return errorResponse(error);
  }
}
