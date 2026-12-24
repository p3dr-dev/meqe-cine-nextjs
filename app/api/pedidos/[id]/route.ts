import { getPublicOrder } from '@/lib/server/booking';
import { errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return jsonResponse({ error: 'ORDER_NOT_FOUND', message: 'Reserva não encontrada. Confira se o código/link está completo; logado, veja Minhas reservas da conta. Se a sessão é hoje, a bilheteria pode ajudar presencialmente.' }, 404);
    }
    return jsonResponse(await getPublicOrder(id));
  } catch (error) {
    return errorResponse(error);
  }
}
