import { createScreening, getManagedScreenings } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';
import { assertSameOrigin, errorResponse, jsonResponse, parseJsonBody } from '@/lib/server/security';
import { requireAdmin } from '@/lib/server/accounts';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return jsonResponse({ screenings: await getManagedScreenings() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const authMethod = await requireAdmin(request);
    if (authMethod !== 'bearer') assertSameOrigin(request);
    const body = await parseJsonBody(request, 64_000);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new AppError('Dados da sessão inválidos.', 'INVALID_REQUEST', 400);
    }
    const value = body as Record<string, unknown>;
    const title = typeof value.title === 'string' ? value.title.trim() : '';
    const startsAtInput = typeof value.startsAt === 'string' ? value.startsAt : '';
    if (title.length < 2 || title.length > 160) {
      throw new AppError('Informe um título entre 2 e 160 caracteres.', 'INVALID_REQUEST', 400);
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(startsAtInput)) {
      throw new AppError('Informe a data com fuso horário, por exemplo 2027-01-15T20:00:00-03:00.', 'INVALID_REQUEST', 400);
    }
    const startsAt = new Date(startsAtInput);
    if (!Number.isFinite(startsAt.getTime()) || startsAt.getTime() <= Date.now()) {
      throw new AppError('A sessão deve começar no futuro.', 'INVALID_REQUEST', 400);
    }
    if (!Array.isArray(value.seats) || value.seats.length < 1 || value.seats.length > 600) {
      throw new AppError('Informe de 1 a 600 assentos no mapa da sala.', 'INVALID_REQUEST', 400);
    }
    const seats = value.seats.map((seat) => {
      if (typeof seat !== 'string' || !/^[A-Z][A-Z0-9_-]{0,9}$/i.test(seat.trim())) {
        throw new AppError('O mapa contém um código de assento inválido.', 'INVALID_REQUEST', 400);
      }
      return seat.trim().toUpperCase();
    });
    if (new Set(seats).size !== seats.length) {
      throw new AppError('O mapa não pode conter assentos duplicados.', 'INVALID_REQUEST', 400);
    }

    return jsonResponse(await createScreening(title, startsAt, seats), 201);
  } catch (error) {
    return errorResponse(error);
  }
}
