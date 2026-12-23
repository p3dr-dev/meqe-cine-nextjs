import { requireAdmin } from '@/lib/server/accounts';
import { getAdminSummary } from '@/lib/server/booking';
import { normalizeKpiPeriod } from '@/lib/shared/kpi';
import { errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

/** Resumo agregado do painel (sessões abertas, pedidos e receita) por período. */
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const period = normalizeKpiPeriod(new URL(request.url).searchParams.get('periodo'));
    return jsonResponse(await getAdminSummary(period));
  } catch (error) {
    return errorResponse(error);
  }
}
