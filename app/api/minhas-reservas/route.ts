import { getUserFromRequest } from '@/lib/server/accounts';
import { getUserOrders } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';
import { errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) throw new AppError('Entre na sua conta para ver suas reservas.', 'UNAUTHORIZED', 401);
    const params = new URL(request.url).searchParams;
    return jsonResponse(await getUserOrders(
      user.id,
      Number(params.get('limite') ?? 20),
      Number(params.get('offset') ?? 0),
      params.get('status') ?? 'all',
    ));
  } catch (error) {
    return errorResponse(error);
  }
}
