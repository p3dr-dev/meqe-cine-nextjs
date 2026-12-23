import { changeAccountRole, deleteAccount, getUserFromRequest, requireAdmin } from '@/lib/server/accounts';
import { AppError } from '@/lib/server/errors';
import { assertSameOrigin, errorResponse, jsonResponse, parseJsonBody } from '@/lib/server/security';

export const runtime = 'nodejs';

/** Promove ou rebaixa uma conta (cliente ↔ administrador); exige admin e registra auditoria. */
export async function PATCH(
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
    const body = await parseJsonBody(request, 1_000);
    const role = body && typeof body === 'object' && !Array.isArray(body) ? (body as { role?: unknown }).role : undefined;
    return jsonResponse({ user: await changeAccountRole(actor, id, role) });
  } catch (error) {
    return errorResponse(error);
  }
}

/** Exclui uma conta sem pedidos; exige admin e registra auditoria. */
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
    return jsonResponse(await deleteAccount(actor, id));
  } catch (error) {
    return errorResponse(error);
  }
}
