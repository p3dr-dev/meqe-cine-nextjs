import { AppError } from './errors';
import { parseJsonBody } from './security';
import { ReservationValidationError, validateReservationPayload } from '@/lib/shared/reservation';
import type { ReservationRequest } from './booking';

export async function parseReservationRequest(request: Request): Promise<ReservationRequest> {
  const body = await parseJsonBody(request, 12_000);
  try {
    return validateReservationPayload(body, request.headers.get('idempotency-key') ?? '');
  } catch (error) {
    if (error instanceof ReservationValidationError) {
      throw new AppError(error.message, 'INVALID_REQUEST', 400);
    }
    throw error;
  }
}
