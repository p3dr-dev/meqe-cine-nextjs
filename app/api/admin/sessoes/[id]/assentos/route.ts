import { updateScreeningSeats } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';
import { assertSameOrigin, errorResponse, jsonResponse, parseJsonBody } from '@/lib/server/security';
import { requireAdmin } from '@/lib/server/accounts';
import { isValidSeatCode, normalizeSeat } from '@/lib/shared/rules';

export const runtime = 'nodejs';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const authMethod = await requireAdmin(request);
    if (authMethod !== 'bearer') assertSameOrigin(request);
    const { id } = await params;
    if (!/^\d{2}-\d{2}-\d{4}-\d{2}h\d{2}$/.test(id)) {
      throw new AppError('A sessão não foi encontrada.', 'SCREENING_NOT_FOUND', 404);
    }

    const body = await parseJsonBody(request, 64_000);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new AppError('Dados do mapa inválidos.', 'INVALID_REQUEST', 400);
    }
    const seatsInput = (body as Record<string, unknown>).seats;
    if (!Array.isArray(seatsInput) || seatsInput.length < 1 || seatsInput.length > 600) {
      throw new AppError('Informe de 1 a 600 assentos no mapa da sala.', 'INVALID_REQUEST', 400);
    }
    const seats = seatsInput.map((seat) => {
      if (!isValidSeatCode(seat)) {
        throw new AppError('O mapa contém um código de assento inválido.', 'INVALID_REQUEST', 400);
      }
      return normalizeSeat(seat) as string;
    });
    if (new Set(seats).size !== seats.length) {
      throw new AppError('O mapa não pode conter assentos duplicados.', 'INVALID_REQUEST', 400);
    }

    return jsonResponse(await updateScreeningSeats(id, seats));
  } catch (error) {
    return errorResponse(error);
  }
}
