import { settleOrder } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';
import { assertSameOrigin, errorResponse, jsonResponse, parseJsonBody } from '@/lib/server/security';
import { requireAdmin } from '@/lib/server/accounts';

export const runtime = 'nodejs';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const authMethod = await requireAdmin(request);
    if (authMethod !== 'bearer') assertSameOrigin(request);
    const { id } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      throw new AppError('A reserva não foi encontrada.', 'ORDER_NOT_FOUND', 404);
    }
    const body = await parseJsonBody(request, 4_000);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new AppError('Dados de atualização inválidos.', 'INVALID_REQUEST', 400);
    }
    const value = body as Record<string, unknown>;
    if (value.action !== 'mark-paid' && value.action !== 'cancel' && value.action !== 'check-in') {
      throw new AppError('Ação administrativa inválida.', 'INVALID_REQUEST', 400);
    }
    const verifiedHalfSeats = value.action === 'mark-paid' ? value.verifiedHalfSeats ?? [] : [];
    if (!Array.isArray(verifiedHalfSeats) || verifiedHalfSeats.length > 10 || verifiedHalfSeats.some((seat) => typeof seat !== 'string' || !/^[A-Z][A-Z0-9_-]{0,9}$/i.test(seat))) {
      throw new AppError('Lista de comprovações inválida.', 'INVALID_REQUEST', 400);
    }

    const normalized = (verifiedHalfSeats as string[]).map((seat) => seat.toUpperCase());
    return jsonResponse(await settleOrder(id, value.action, normalized));
  } catch (error) {
    return errorResponse(error);
  }
}
