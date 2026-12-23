import type { CsvOrder } from '@/lib/shared/csv';
import { ordersToCsv } from '@/lib/shared/csv';
import { getAdminOrders, type AdminOrderFilters } from '@/lib/server/booking';
import { errorResponse, jsonResponse } from '@/lib/server/security';
import { requireAdmin } from '@/lib/server/accounts';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const params = new URL(request.url).searchParams;
    const status = params.get('status');
    const sort = params.get('sort');
    const filters: AdminOrderFilters = {
      query: params.get('q') ?? '',
      status: status === 'held' || status === 'paid' ? status : 'all',
      screeningId: params.get('screeningId') ?? '',
      sort: sort === 'oldest' || sort === 'value-desc' || sort === 'value-asc' || sort === 'status' ? sort : 'recent',
      from: params.get('from') ?? '',
      to: params.get('to') ?? '',
    };

    if (params.get('format') === 'csv') {
      // Exporta todas as páginas, não só a primeira, respeitando os filtros ativos.
      const all: Awaited<ReturnType<typeof getAdminOrders>>['orders'] = [];
      let total = Infinity;
      while (all.length < total) {
        const page = await getAdminOrders(200, all.length, filters);
        total = page.total;
        if (!page.orders.length) break;
        all.push(...page.orders);
      }
      const stamp = new Date().toISOString().slice(0, 10);
      return new Response(ordersToCsv(all as CsvOrder[]), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="meqe-cine-pedidos-' + stamp + '.csv"',
          'Cache-Control': 'no-store',
        },
      });
    }

    return jsonResponse(await getAdminOrders(
      Number(params.get('limite') ?? 100),
      Number(params.get('offset') ?? 0),
      filters,
    ));
  } catch (error) {
    return errorResponse(error);
  }
}
