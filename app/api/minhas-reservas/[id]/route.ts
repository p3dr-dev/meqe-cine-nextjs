import { getUserFromRequest } from '@/lib/server/accounts';
import { cancelUserOrder } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';
import { assertSameOrigin, errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

/** O cliente cancela uma pré-reserva da própria conta e libera os assentos. */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const user = await getUserFromRequest(request);
    if (!user) throw new AppError('Entre na sua conta para cancelar a reserva.', 'UNAUTHORIZED', 401);
    const { id } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      throw new AppError('A reserva não foi encontrada.', 'ORDER_NOT_FOUND', 404);
    }
    return jsonResponse(await cancelUserOrder(user.id, id));
  } catch (error) {
    return errorResponse(error);
  }
}
