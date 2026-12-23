import { deleteScreening, updateScreening } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';
import { assertSameOrigin, errorResponse, jsonResponse, parseJsonBody } from '@/lib/server/security';
import { requireAdmin } from '@/lib/server/accounts';

export const runtime = 'nodejs';

export async function PATCH(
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
    const body = await parseJsonBody(request, 2_000);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new AppError('Dados da sessão inválidos.', 'INVALID_REQUEST', 400);
    }
    const value = body as Record<string, unknown>;
    const changes: { title?: string; startsAt?: Date; salesEnabled?: boolean } = {};
    if (value.salesEnabled !== undefined) {
      if (typeof value.salesEnabled !== 'boolean') throw new AppError('Informe salesEnabled como booleano.', 'INVALID_REQUEST', 400);
      changes.salesEnabled = value.salesEnabled;
    }
    if (value.title !== undefined) {
      if (typeof value.title !== 'string' || value.title.trim().length < 2 || value.title.trim().length > 160) {
        throw new AppError('Informe um título entre 2 e 160 caracteres.', 'INVALID_REQUEST', 400);
      }
      changes.title = value.title.trim();
    }
    if (value.startsAt !== undefined) {
      const startsAtInput = typeof value.startsAt === 'string' ? value.startsAt : '';
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(startsAtInput)) {
        throw new AppError('Informe a data com fuso horário, por exemplo 2027-01-15T20:00:00-03:00.', 'INVALID_REQUEST', 400);
      }
      const startsAt = new Date(startsAtInput);
      if (!Number.isFinite(startsAt.getTime()) || startsAt.getTime() <= Date.now()) {
        throw new AppError('A sessão deve começar no futuro.', 'INVALID_REQUEST', 400);
      }
      changes.startsAt = startsAt;
    }
    if (Object.keys(changes).length === 0) {
      throw new AppError('Informe salesEnabled, title ou startsAt.', 'INVALID_REQUEST', 400);
    }
    return jsonResponse(await updateScreening(id, changes));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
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
    return jsonResponse(await deleteScreening(id));
  } catch (error) {
    return errorResponse(error);
  }
}
