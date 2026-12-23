import { createAccount, exportAccounts, getUserFromRequest, listAccounts, recordAccountAudit, requireAdmin, type AccountListFilters } from '@/lib/server/accounts';
import { accountsToCsv } from '@/lib/shared/csv';
import { assertSameOrigin, errorResponse, jsonResponse, parseJsonBody } from '@/lib/server/security';

export const runtime = 'nodejs';

/** Lista as contas cadastradas; exige autenticação administrativa. */
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const params = new URL(request.url).searchParams;
    const role = params.get('role');
    const sort = params.get('sort');
    const filters: AccountListFilters = {
      query: params.get('q') ?? '',
      role: role === 'admin' || role === 'customer' ? role : 'all',
      sort: sort === 'name' || sort === 'role' ? sort : 'recent',
    };

    if (params.get('format') === 'csv') {
      const stamp = new Date().toISOString().slice(0, 10);
      return new Response(accountsToCsv(await exportAccounts(filters)), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="meqe-cine-contas-' + stamp + '.csv"',
          'Cache-Control': 'no-store',
        },
      });
    }

    return jsonResponse(await listAccounts(
      Number(params.get('limite') ?? 100),
      Number(params.get('offset') ?? 0),
      filters,
    ));
  } catch (error) {
    return errorResponse(error);
  }
}

/** Cria uma conta de administrador; exige token administrativo ou conta admin logada. */
export async function POST(request: Request) {
  try {
    const authMethod = await requireAdmin(request);
    if (authMethod !== 'bearer') assertSameOrigin(request);
    const actor = (await getUserFromRequest(request).catch(() => null))?.id ?? 'admin-token';
    const body = await parseJsonBody(request, 4_000);
    const user = await createAccount(body, ['admin']);
    await recordAccountAudit(actor, user.id, 'account-created');
    return jsonResponse({ user }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
