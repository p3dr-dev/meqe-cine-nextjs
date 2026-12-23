import { exportAccountAudit, getAccountAudit, requireAdmin } from '@/lib/server/accounts';
import { auditToCsv } from '@/lib/shared/audit';
import { errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

/** Lista as últimas ações da equipe sobre contas (JSON ou CSV); exige autenticação administrativa. */
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const params = new URL(request.url).searchParams;
    const filters = {
      action: params.get('action') ?? '',
      from: params.get('from') ?? '',
      to: params.get('to') ?? '',
    };

    if (params.get('format') === 'csv') {
      const stamp = new Date().toISOString().slice(0, 10);
      return new Response(auditToCsv(await exportAccountAudit(filters)), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="meqe-cine-auditoria-${stamp}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    return jsonResponse(await getAccountAudit(
      Number(params.get('limite') ?? 50),
      Number(params.get('offset') ?? 0),
      filters,
    ));
  } catch (error) {
    return errorResponse(error);
  }
}
