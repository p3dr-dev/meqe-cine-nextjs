import { getUserFromRequest } from '@/lib/server/accounts';
import { jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    return jsonResponse({ user: await getUserFromRequest(request) });
  } catch {
    return jsonResponse({ user: null });
  }
}
