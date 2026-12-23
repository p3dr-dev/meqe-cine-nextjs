import { getDailyReport, getReportSeries } from '@/lib/server/booking';
import { csvCell } from '@/lib/shared/csv';
import { errorResponse, jsonResponse } from '@/lib/server/security';
import { requireAdmin } from '@/lib/server/accounts';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const params = new URL(request.url).searchParams;
    const day = params.get('dia') ?? undefined;
    const daysParam = params.get('dias');
    const days = daysParam === null ? 1 : Number(daysParam);

    if (params.get('format') === 'csv') {
      const series = await getReportSeries(day, days);
      const lines = [
        ['data', 'receita_centavos', 'pedidos_pagos', 'ingressos_retirados'],
        ...series.map((item) => [item.date, item.revenueCents, item.paidOrders, item.checkedInTickets]),
      ];
      const csv = '\uFEFF' + lines.map((row) => row.map(csvCell).join(';')).join('\r\n');
      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="meqe-cine-relatorio-' + series[0].date + '.csv"',
          'Cache-Control': 'no-store',
        },
      });
    }

    return jsonResponse(await getDailyReport(day, days));
  } catch (error) {
    return errorResponse(error);
  }
}
