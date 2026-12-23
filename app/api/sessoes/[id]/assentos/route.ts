import { getScreeningSeats } from '@/lib/server/booking';
import { errorResponse, jsonResponse } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    return jsonResponse(await getScreeningSeats(id));
  } catch (error) {
    return errorResponse(error);
  }
}
