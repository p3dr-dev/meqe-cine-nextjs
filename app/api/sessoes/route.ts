import { getUpcomingScreenings } from '@/lib/server/booking';
import { errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function GET() {
  try {
    return jsonResponse({ screenings: await getUpcomingScreenings() });
  } catch (error) {
    return errorResponse(error);
  }
}
