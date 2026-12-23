import { getUserFromRequest } from '@/lib/server/accounts';
import { createReservation } from '@/lib/server/booking';
import { errorResponse, jsonResponse } from '@/lib/server/security';
import { assertSameOrigin, getRateLimitIdentity } from '@/lib/server/security';
import { parseReservationRequest } from '@/lib/server/validation';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const input = await parseReservationRequest(request);
    const identity = getRateLimitIdentity(request);
    const user = await getUserFromRequest(request).catch(() => null);
    const reservation = await createReservation(input, identity, user?.id ?? null);
    return jsonResponse(reservation, reservation.reused ? 200 : 201);
  } catch (error) {
    return errorResponse(error);
  }
}
