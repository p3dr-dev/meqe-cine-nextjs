import { getUserFromRequest, listUserSessions } from '@/lib/server/accounts';
import { getUserOrders } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';
import { errorResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

/** Exporta em JSON os dados pessoais da conta logada (LGPD). */
export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) throw new AppError('Entre na sua conta para baixar seus dados.', 'UNAUTHORIZED', 401);
    // Exporta todas as reservas da conta, não só a primeira página.
    const first = await getUserOrders(user.id, 200, 0);
    const { sessions } = await listUserSessions(request);
    const orders = [...first.orders];
    while (orders.length < first.total) {
      const page = await getUserOrders(user.id, 200, orders.length);
      if (!page.orders.length) break;
      orders.push(...page.orders);
    }
    return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), user, sessions, orders }, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="meqe-cine-meus-dados.json"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
