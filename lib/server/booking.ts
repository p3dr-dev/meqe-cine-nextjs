import { createHash, randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { getPool, query, withTransaction } from './db';
import { AppError } from './errors';
import { canRequestHalfTickets, halfTicketQuota } from '@/lib/shared/rules';
import { spDayStart, spNextDayStart } from '@/lib/shared/day-range';
import { summarizeOrderCounts } from '@/lib/shared/order-counts';
import { summarizeScreeningAttendance } from '@/lib/shared/attendance';
import { unavailableSeatCodes } from '@/lib/shared/seat-availability';
import { deriveOrderSource } from '@/lib/shared/order-source';
import type { KpiPeriod } from '@/lib/shared/kpi';
import { escapeLike } from '@/lib/shared/search';

export const FULL_PRICE_CENTS = 4_000;
export const HALF_PRICE_CENTS = 2_000;
export const HOLD_MINUTES = 15;
export const MAX_SEATS_PER_ORDER = 10;

export type TicketType = 'full' | 'half';

export interface RequestedSeat {
  seat: string;
  type: TicketType;
  halfConfirmed: boolean;
}

export interface ReservationRequest {
  screeningId: string;
  idempotencyKey: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string | null;
  dataNoticeAccepted: boolean;
  seats: RequestedSeat[];
}

interface ScreeningRow {
  id: string;
  title: string;
  starts_at: Date;
  seat_capacity: number;
  available_count: string;
  half_remaining: string;
}

function fail(message: string, code: string, status: number, details?: unknown): never {
  throw new AppError(message, code, status, details);
}

function canonicalRequestHash(input: ReservationRequest): string {
  const canonical = JSON.stringify({
    screeningId: input.screeningId,
    buyerName: input.buyerName,
    buyerPhone: input.buyerPhone,
    buyerEmail: input.buyerEmail,
    dataNoticeAccepted: input.dataNoticeAccepted,
    seats: [...input.seats].sort((a, b) => a.seat.localeCompare(b.seat)),
    paymentMethod: 'counter',
  });
  return createHash('sha256').update(canonical).digest('hex');
}

async function expireReservations(client: PoolClient, screeningId?: string): Promise<void> {
  await client.query(
    `DELETE FROM cinema_reservation_rate_limits
     WHERE window_start < NOW() - INTERVAL '24 hours'`,
  );
  await client.query(
    `DELETE FROM cinema_admin_login_rate_limits
     WHERE window_start < NOW() - INTERVAL '24 hours'`,
  );
  const values = screeningId ? [screeningId] : [];
  const scope = screeningId ? ' AND screening_id = $1' : '';
  await client.query(
    `UPDATE cinema_orders SET status = 'expired'
     WHERE status = 'held' AND expires_at <= NOW()${scope}`,
    values,
  );
  await client.query(
    `UPDATE cinema_seats
     SET state = 'available', reservation_order_id = NULL, ticket_type = NULL,
         price_cents = NULL, half_confirmed_at = NULL, hold_expires_at = NULL
     WHERE state = 'held' AND hold_expires_at <= NOW()${scope}`,
    values,
  );
}

export async function getUpcomingScreenings() {
  return withTransaction(async (client) => {
    await expireReservations(client);
    const result = await client.query<ScreeningRow>(`
      SELECT screening.id, screening.title, screening.starts_at, screening.seat_capacity,
        COUNT(seat.seat_code) FILTER (WHERE seat.state = 'available') AS available_count,
        GREATEST(
          FLOOR(screening.seat_capacity * 0.4)::INTEGER -
          COUNT(seat.seat_code) FILTER (WHERE seat.state IN ('held', 'sold') AND seat.ticket_type = 'half'),
          0
        ) AS half_remaining
      FROM cinema_screenings AS screening
      LEFT JOIN cinema_seats AS seat ON seat.screening_id = screening.id
      WHERE screening.sales_enabled = TRUE AND screening.starts_at > NOW()
      GROUP BY screening.id
      ORDER BY screening.starts_at ASC
    `);

    return result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      startsAt: row.starts_at.toISOString(),
      seatCapacity: row.seat_capacity,
      availableSeats: Number(row.available_count),
      halfTicketsRemaining: Number(row.half_remaining),
    }));
  });
}

export async function getManagedScreenings() {
  return withTransaction(async (client) => {
    await expireReservations(client);
    const result = await client.query<ScreeningRow & {
      sales_enabled: boolean;
      order_count: string;
      sold_count: string;
      held_count: string;
      revenue_cents: string;
      seat_codes: string[] | null;
    }>(`
      SELECT screening.id, screening.title, screening.starts_at, screening.seat_capacity,
        screening.sales_enabled,
        (SELECT COUNT(*) FROM cinema_orders AS orders WHERE orders.screening_id = screening.id) AS order_count,
        COUNT(seat.seat_code) FILTER (WHERE seat.state = 'available') AS available_count,
        COUNT(seat.seat_code) FILTER (WHERE seat.state = 'sold') AS sold_count,
        COUNT(seat.seat_code) FILTER (WHERE seat.state = 'held') AS held_count,
        ARRAY_AGG(seat.seat_code ORDER BY seat.seat_code) FILTER (WHERE seat.seat_code IS NOT NULL) AS seat_codes,
        (SELECT COALESCE(SUM(orders.total_cents), 0) FROM cinema_orders AS orders
          WHERE orders.screening_id = screening.id AND orders.status = 'paid') AS revenue_cents,
        GREATEST(
          FLOOR(screening.seat_capacity * 0.4)::INTEGER -
          COUNT(seat.seat_code) FILTER (WHERE seat.state IN ('held', 'sold') AND seat.ticket_type = 'half'),
          0
        ) AS half_remaining
      FROM cinema_screenings AS screening
      LEFT JOIN cinema_seats AS seat ON seat.screening_id = screening.id
      WHERE screening.starts_at > NOW()
      GROUP BY screening.id
      ORDER BY screening.starts_at ASC
    `);

    return result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      startsAt: row.starts_at.toISOString(),
      seatCapacity: row.seat_capacity,
      availableSeats: Number(row.available_count),
      halfTicketsRemaining: Number(row.half_remaining),
      salesEnabled: row.sales_enabled,
      orderCount: Number(row.order_count),
      soldSeats: Number(row.sold_count),
      heldSeats: Number(row.held_count),
      revenueCents: Number(row.revenue_cents),
      seatCodes: row.seat_codes ?? [],
    }));
  });
}

export async function getScreeningSummary(screeningId: string) {
  const result = await query<{ id: string; title: string; starts_at: Date }>(
    'SELECT id, title, starts_at FROM cinema_screenings WHERE id = $1 AND sales_enabled = TRUE',
    [screeningId],
  );
  if (!result.rowCount) fail('A sessão não foi encontrada.', 'SCREENING_NOT_FOUND', 404);
  return {
    id: result.rows[0].id,
    title: result.rows[0].title,
    startsAt: result.rows[0].starts_at.toISOString(),
  };
}

export async function createScreening(title: string, startsAt: Date, seats: string[]) {
  return withTransaction(async (client) => {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(startsAt);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const id = `${values.day}-${values.month}-${values.year}-${values.hour}h${values.minute}`;
    const created = await client.query(
      `INSERT INTO cinema_screenings (id, title, starts_at, seat_capacity, sales_enabled)
       VALUES ($1, $2, $3, $4, FALSE)
       ON CONFLICT (id) DO NOTHING
       RETURNING id`,
      [id, title, startsAt.toISOString(), seats.length],
    );
    if (!created.rowCount) fail('Já existe uma sessão nesse horário.', 'SCREENING_CONFLICT', 409);

    await client.query(
      `INSERT INTO cinema_seats (screening_id, seat_code)
       SELECT $1, supplied.seat_code FROM UNNEST($2::TEXT[]) AS supplied(seat_code)`,
      [id, seats],
    );
    return { id, title, startsAt: startsAt.toISOString(), seatCapacity: seats.length };
  });
}

export async function updateScreening(
  screeningId: string,
  changes: { title?: string; startsAt?: Date; salesEnabled?: boolean },
) {
  return withTransaction(async (client) => {
    const result = await client.query<{ id: string; title: string; starts_at: Date; sales_enabled: boolean }>(
      'SELECT id, title, starts_at, sales_enabled FROM cinema_screenings WHERE id = $1 FOR UPDATE',
      [screeningId],
    );
    if (!result.rowCount) fail('A sessão não foi encontrada.', 'SCREENING_NOT_FOUND', 404);
    const current = result.rows[0];
    const nextStartsAt = changes.startsAt ?? current.starts_at;
    const nextSales = changes.salesEnabled ?? current.sales_enabled;

    if (nextSales && nextStartsAt.getTime() <= Date.now() + HOLD_MINUTES * 60_000) {
      fail('Não é possível abrir uma sessão com início iminente ou já ocorrido.', 'SALES_CLOSED', 409);
    }
    if (changes.startsAt) {
      const conflict = await client.query(
        'SELECT 1 FROM cinema_screenings WHERE starts_at = $1 AND id <> $2',
        [changes.startsAt.toISOString(), screeningId],
      );
      if (conflict.rowCount) fail('Já existe uma sessão nesse horário.', 'SCREENING_CONFLICT', 409);
    }

    await client.query(
      'UPDATE cinema_screenings SET title = $2, starts_at = $3, sales_enabled = $4 WHERE id = $1',
      [screeningId, changes.title ?? current.title, nextStartsAt.toISOString(), nextSales],
    );
    return { id: screeningId, title: changes.title ?? current.title, startsAt: nextStartsAt.toISOString(), salesEnabled: nextSales };
  });
}

function reportWindow(day: string | undefined, days: number): { reference: string; start: string } {
  // O dia é o de São Paulo: sem parâmetro, usa a data de hoje nesse fuso.
  const reference = day ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(reference)) fail('Dia inválido. Use AAAA-MM-DD.', 'INVALID_REQUEST', 400);
  const [year, month, date] = reference.split('-').map(Number);
  const probe = new Date(Date.UTC(year, month - 1, date));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== date) {
    fail('Dia inválido. Use AAAA-MM-DD.', 'INVALID_REQUEST', 400);
  }

  if (!Number.isInteger(days) || days < 1 || days > 31) fail('Período inválido. Use de 1 a 31 dias.', 'INVALID_REQUEST', 400);

  return { reference, start: reference + 'T00:00:00-03:00' };
}

export interface ReportDay {
  date: string;
  revenueCents: number;
  paidOrders: number;
  /** Ingressos = linhas de cinema_order_items dos pedidos pagos (nunca COUNT de pedidos). */
  paidTickets: number;
  checkedInOrders: number;
  /** Ingressos retirados = itens dos pedidos com checked_in_at na janela. */
  checkedInTickets: number;
}

/** Uma linha por dia da janela, mesmo dias sem movimentação. */
export async function getReportSeries(day?: string, days = 1, options: { includeTest?: boolean } = {}): Promise<ReportDay[]> {
  const { start } = reportWindow(day, days);
  const result = await query<{
    dia: string; paid_count: string; paid_tickets_count: string; revenue_cents: string;
    checked_orders_count: string; checked_tickets_count: string;
  }>(
    `SELECT to_char(dias.dia AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS dia,
       (SELECT COUNT(*) FROM cinema_orders AS orders
         WHERE orders.status = 'paid' AND orders.paid_at >= dias.dia AND orders.paid_at < dias.dia + INTERVAL '1 day' AND ($3::boolean OR NOT orders.is_test)) AS paid_count,
       (SELECT COUNT(*) FROM cinema_orders AS orders
         JOIN cinema_order_items AS item ON item.order_id = orders.id
         WHERE orders.status = 'paid' AND orders.paid_at >= dias.dia AND orders.paid_at < dias.dia + INTERVAL '1 day' AND ($3::boolean OR NOT orders.is_test)) AS paid_tickets_count,
       (SELECT COALESCE(SUM(orders.total_cents), 0) FROM cinema_orders AS orders
         WHERE orders.status = 'paid' AND orders.paid_at >= dias.dia AND orders.paid_at < dias.dia + INTERVAL '1 day' AND ($3::boolean OR NOT orders.is_test)) AS revenue_cents,
       (SELECT COUNT(*) FROM cinema_orders AS orders
         WHERE orders.checked_in_at >= dias.dia AND orders.checked_in_at < dias.dia + INTERVAL '1 day' AND ($3::boolean OR NOT orders.is_test)) AS checked_orders_count,
       (SELECT COUNT(*) FROM cinema_orders AS orders
         JOIN cinema_order_items AS item ON item.order_id = orders.id
         WHERE orders.checked_in_at >= dias.dia AND orders.checked_in_at < dias.dia + INTERVAL '1 day' AND ($3::boolean OR NOT orders.is_test)) AS checked_tickets_count
     FROM generate_series($1::timestamptz, $1::timestamptz + make_interval(days => $2::int) - INTERVAL '1 day', INTERVAL '1 day') AS dias(dia)
     ORDER BY dias.dia`,
    [start, days, options.includeTest ?? false],
  );
  return result.rows.map((row) => ({
    date: row.dia,
    revenueCents: Number(row.revenue_cents),
    paidOrders: Number(row.paid_count),
    paidTickets: Number(row.paid_tickets_count),
    checkedInOrders: Number(row.checked_orders_count),
    checkedInTickets: Number(row.checked_tickets_count),
  }));
}

export async function getDailyReport(day?: string, days = 1, options: { includeTest?: boolean } = {}) {
  const { reference, start } = reportWindow(day, days);
  const result = await query<{
    paid_count: string; paid_tickets_count: string; revenue_cents: string;
    checked_orders_count: string; checked_tickets_count: string;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'paid' AND paid_at >= $1::timestamptz AND paid_at < $1::timestamptz + make_interval(days => $2::int) AND ($3::boolean OR NOT is_test)) AS paid_count,
       (SELECT COUNT(*) FROM cinema_orders AS orders
         JOIN cinema_order_items AS item ON item.order_id = orders.id
         WHERE orders.status = 'paid' AND orders.paid_at >= $1::timestamptz AND orders.paid_at < $1::timestamptz + make_interval(days => $2::int) AND ($3::boolean OR NOT orders.is_test)) AS paid_tickets_count,
       COALESCE(SUM(total_cents) FILTER (WHERE status = 'paid' AND paid_at >= $1::timestamptz AND paid_at < $1::timestamptz + make_interval(days => $2::int) AND ($3::boolean OR NOT is_test)), 0) AS revenue_cents,
       COUNT(*) FILTER (WHERE checked_in_at >= $1::timestamptz AND checked_in_at < $1::timestamptz + make_interval(days => $2::int) AND ($3::boolean OR NOT is_test)) AS checked_orders_count,
       (SELECT COUNT(*) FROM cinema_orders AS orders
         JOIN cinema_order_items AS item ON item.order_id = orders.id
         WHERE orders.checked_in_at >= $1::timestamptz AND orders.checked_in_at < $1::timestamptz + make_interval(days => $2::int) AND ($3::boolean OR NOT orders.is_test)) AS checked_tickets_count
     FROM cinema_orders`,
    [start, days, options.includeTest ?? false],
  );
  return {
    date: reference,
    days,
    revenueCents: Number(result.rows[0].revenue_cents),
    paidOrders: Number(result.rows[0].paid_count),
    paidTickets: Number(result.rows[0].paid_tickets_count),
    checkedInOrders: Number(result.rows[0].checked_orders_count),
    checkedInTickets: Number(result.rows[0].checked_tickets_count),
  };
}

export interface AdminSummary {
  period: KpiPeriod;
  sessionsOpen: number;
  waitingOrders: number;
  paidOrders: number;
  /** Ingressos dos pedidos pagos no periodo (itens), ao lado de paidOrders. */
  paidTickets: number;
  /** Pedidos com checked_in_at no periodo (mesma canonicalizacao do relatorio). */
  checkedInOrders: number;
  /** Ingressos retirados no periodo: itens dos pedidos com checked_in_at (nunca COUNT de pedidos). */
  checkedInTickets: number;
  revenueCents: number;
}

/** Resumo do painel agregado no banco; o período é recortado nos dias de São Paulo. */
export async function getAdminSummary(period: KpiPeriod = 'all', options: { includeTest?: boolean } = {}): Promise<AdminSummary> {
  const result = await query<{
    sessions_open: string;
    waiting_orders: string;
    paid_orders: string;
    paid_tickets: string;
    checked_in_orders: string;
    checked_in_tickets: string;
    revenue_cents: string;
  }>(
    `WITH period AS (
       SELECT CASE $1
         WHEN 'today' THEN date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'
         WHEN 'week' THEN date_trunc('week', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'
         ELSE NULL
       END AS start
     )
     SELECT
       (SELECT COUNT(*) FROM cinema_screenings, period
         WHERE sales_enabled AND starts_at > NOW() AND (period.start IS NULL OR starts_at >= period.start)) AS sessions_open,
       (SELECT COUNT(*) FROM cinema_orders AS orders
         JOIN cinema_screenings AS screening ON screening.id = orders.screening_id, period
         WHERE orders.status = 'held' AND orders.expires_at > NOW()
           AND (period.start IS NULL OR screening.starts_at >= period.start) AND ($2::boolean OR NOT orders.is_test)) AS waiting_orders,
       (SELECT COUNT(*) FROM cinema_orders, period
         WHERE status = 'paid' AND (period.start IS NULL OR paid_at >= period.start) AND ($2::boolean OR NOT is_test)) AS paid_orders,
       (SELECT COUNT(*) FROM cinema_order_items AS item
         JOIN cinema_orders AS orders ON orders.id = item.order_id, period
         WHERE orders.status = 'paid' AND (period.start IS NULL OR orders.paid_at >= period.start) AND ($2::boolean OR NOT orders.is_test)) AS paid_tickets,
       (SELECT COUNT(*) FROM cinema_orders, period
         WHERE checked_in_at IS NOT NULL AND (period.start IS NULL OR checked_in_at >= period.start) AND ($2::boolean OR NOT is_test)) AS checked_in_orders,
       (SELECT COUNT(*) FROM cinema_order_items AS item
         JOIN cinema_orders AS orders ON orders.id = item.order_id, period
         WHERE orders.checked_in_at IS NOT NULL AND (period.start IS NULL OR orders.checked_in_at >= period.start) AND ($2::boolean OR NOT orders.is_test)) AS checked_in_tickets,
       (SELECT COALESCE(SUM(total_cents), 0) FROM cinema_orders, period
         WHERE status = 'paid' AND (period.start IS NULL OR paid_at >= period.start) AND ($2::boolean OR NOT is_test)) AS revenue_cents`,
    [period, options.includeTest ?? false],
  );
  const row = result.rows[0];
  return {
    period,
    sessionsOpen: Number(row.sessions_open),
    waitingOrders: Number(row.waiting_orders),
    paidOrders: Number(row.paid_orders),
    paidTickets: Number(row.paid_tickets),
    checkedInOrders: Number(row.checked_in_orders),
    checkedInTickets: Number(row.checked_in_tickets),
    revenueCents: Number(row.revenue_cents),
  };
}

export interface ScreeningAttendance {
  screeningId: string;
  startsAt: string;
  seatCapacity: number;
  paidOrders: number;
  paidTickets: number;
  /** Pedidos PAGOS retirados da sessao (recorte paid-only do no-show; difere do checkedInOrders
   *  canonico do relatorio, que nao filtra status - spec Financeiro/no-show secao 2). */
  paidCheckedInOrders: number;
  paidCheckedInTickets: number;
  noShowOrders: number;
  /** Ingressos dos pedidos no-show (derivado dos itens; Dados valida antes de virar metrica oficial). */
  noShowTickets: number;
  taxaNoShowPedidos: number | null;
  taxaRetiradaPedidos: number | null;
  ocupacaoSessao: number | null;
  revenueCents: number;
}

/** No-show por sessao madura (starts_at ha >2h): pagos x retirados agrupados por screening,
 *  somente leitura; ingressos sempre derivados dos itens (anexo do Financeiro, sem rota nova). */
export async function getMatureScreeningAttendance(options: { includeTest?: boolean } = {}): Promise<ScreeningAttendance[]> {
  const result = await query<{
    screening_id: string; starts_at: Date; seat_capacity: number;
    paid_orders: string; paid_tickets: string;
    checked_orders: string; checked_tickets: string;
    no_show_orders: string; no_show_tickets: string; revenue_cents: string;
  }>(
    `WITH per_order AS (
       SELECT orders.screening_id, orders.total_cents, orders.checked_in_at,
         COUNT(item.order_id) AS items
       FROM cinema_orders AS orders
       LEFT JOIN cinema_order_items AS item ON item.order_id = orders.id
       WHERE orders.status = 'paid' AND ($1::boolean OR NOT orders.is_test)
       GROUP BY orders.id, orders.screening_id, orders.total_cents, orders.checked_in_at
     )
     SELECT screening.id AS screening_id, screening.starts_at, screening.seat_capacity,
       COUNT(per_order.screening_id) AS paid_orders,
       COALESCE(SUM(per_order.items), 0) AS paid_tickets,
       COUNT(per_order.screening_id) FILTER (WHERE per_order.checked_in_at IS NOT NULL) AS checked_orders,
       COALESCE(SUM(per_order.items) FILTER (WHERE per_order.checked_in_at IS NOT NULL), 0) AS checked_tickets,
       COUNT(per_order.screening_id) FILTER (WHERE per_order.checked_in_at IS NULL) AS no_show_orders,
       COALESCE(SUM(per_order.items) FILTER (WHERE per_order.checked_in_at IS NULL), 0) AS no_show_tickets,
       COALESCE(SUM(per_order.total_cents), 0) AS revenue_cents
     FROM cinema_screenings AS screening
     LEFT JOIN per_order ON per_order.screening_id = screening.id
     WHERE screening.starts_at <= NOW() - INTERVAL '2 hours'
     GROUP BY screening.id, screening.starts_at, screening.seat_capacity
     ORDER BY screening.starts_at ASC, screening.id ASC`,
    [options.includeTest ?? false],
  );
  return result.rows.map((row) => {
    const counts = {
      paidOrders: Number(row.paid_orders),
      paidTickets: Number(row.paid_tickets),
      paidCheckedInOrders: Number(row.checked_orders),
      paidCheckedInTickets: Number(row.checked_tickets),
      seatCapacity: row.seat_capacity,
    };
    return {
      screeningId: row.screening_id,
      startsAt: row.starts_at.toISOString(),
      ...counts,
      ...summarizeScreeningAttendance(counts),
      revenueCents: Number(row.revenue_cents),
    };
  });
}

export async function updateScreeningSeats(screeningId: string, seats: string[]) {
  return withTransaction(async (client) => {
    const screening = await client.query('SELECT id FROM cinema_screenings WHERE id = $1 FOR UPDATE', [screeningId]);
    if (!screening.rowCount) fail('A sessão não foi encontrada.', 'SCREENING_NOT_FOUND', 404);

    const orders = await client.query<{ count: string }>(
      'SELECT COUNT(*) FROM cinema_orders WHERE screening_id = $1',
      [screeningId],
    );
    if (Number(orders.rows[0].count) > 0) {
      fail('Não é possível alterar o mapa de uma sessão com pedidos.', 'SCREENING_HAS_ORDERS', 409);
    }

    await client.query('DELETE FROM cinema_seats WHERE screening_id = $1 AND seat_code <> ALL($2::TEXT[])', [screeningId, seats]);
    await client.query(
      `INSERT INTO cinema_seats (screening_id, seat_code)
       SELECT $1, supplied.seat_code FROM UNNEST($2::TEXT[]) AS supplied(seat_code)
       ON CONFLICT (screening_id, seat_code) DO NOTHING`,
      [screeningId, seats],
    );
    await client.query('UPDATE cinema_screenings SET seat_capacity = $2 WHERE id = $1', [screeningId, seats.length]);
    return { id: screeningId, seatCapacity: seats.length, seats };
  });
}

export async function deleteScreening(screeningId: string) {
  return withTransaction(async (client) => {
    const screening = await client.query<{ id: string }>(
      'SELECT id FROM cinema_screenings WHERE id = $1 FOR UPDATE',
      [screeningId],
    );
    if (!screening.rowCount) fail('A sessão não foi encontrada.', 'SCREENING_NOT_FOUND', 404);

    const orders = await client.query<{ count: string }>(
      'SELECT COUNT(*) FROM cinema_orders WHERE screening_id = $1',
      [screeningId],
    );
    if (Number(orders.rows[0].count) > 0) {
      fail('Não é possível excluir uma sessão com pedidos.', 'SCREENING_HAS_ORDERS', 409);
    }

    await client.query('DELETE FROM cinema_seats WHERE screening_id = $1', [screeningId]);
    await client.query('DELETE FROM cinema_screenings WHERE id = $1', [screeningId]);
    return { id: screeningId, deleted: true };
  });
}

export async function getScreeningSeats(screeningId: string) {
  return withTransaction(async (client) => {
    const screening = await client.query<{ id: string; starts_at: Date; seat_capacity: number }>(
      'SELECT id, starts_at, seat_capacity FROM cinema_screenings WHERE id = $1 AND sales_enabled = TRUE FOR UPDATE',
      [screeningId],
    );
    if (!screening.rowCount) fail('A sessão não foi encontrada.', 'SCREENING_NOT_FOUND', 404);

    await expireReservations(client, screeningId);
    const result = await client.query<{ seat_code: string; state: string }>(
      'SELECT seat_code, state FROM cinema_seats WHERE screening_id = $1 ORDER BY seat_code',
      [screeningId],
    );
    const halfTickets = await client.query<{ count: string }>(
      `SELECT COUNT(*) FROM cinema_seats
       WHERE screening_id = $1 AND state IN ('held', 'sold') AND ticket_type = 'half'`,
      [screeningId],
    );
    const row = screening.rows[0];

    return {
      screeningId,
      startsAt: row.starts_at.toISOString(),
      seatCapacity: row.seat_capacity,
      halfTicketsRemaining: Math.max(0, halfTicketQuota(row.seat_capacity) - Number(halfTickets.rows[0].count)),
      seats: result.rows.map(({ seat_code, state }) => ({
        seat: seat_code,
        available: state === 'available',
      })),
    };
  });
}

async function enforceRateLimit(identity: string, seatCount: number): Promise<void> {
  if (process.env.NODE_ENV === 'development' && process.env.MEQE_DEV_LAN !== '1') return;
  const bucketMs = 15 * 60 * 1_000;
  const windowStart = new Date(Math.floor(Date.now() / bucketMs) * bucketMs).toISOString();
  const result = await query<{ request_count: number; seat_count: number }>(`
    INSERT INTO cinema_reservation_rate_limits (ip_hash, window_start, request_count, seat_count)
    VALUES ($1, $2, 1, $3)
    ON CONFLICT (ip_hash, window_start) DO UPDATE
      SET request_count = cinema_reservation_rate_limits.request_count + 1,
          seat_count = cinema_reservation_rate_limits.seat_count + EXCLUDED.seat_count
    RETURNING request_count, seat_count
  `, [identity, windowStart, seatCount]);

  await query(
    `DELETE FROM cinema_reservation_rate_limits
     WHERE window_start < NOW() - INTERVAL '24 hours'`,
  );

  const usage = result.rows[0];
  if (usage.request_count > 3 || usage.seat_count > 12) {
    fail('Limite temporário de reservas atingido. Tente novamente em alguns minutos.', 'RATE_LIMITED', 429);
  }
}

export async function createReservation(input: ReservationRequest, rateLimitIdentity: string, userId: string | null = null) {
  const retry = await query(
    'SELECT 1 FROM cinema_orders WHERE screening_id = $1 AND idempotency_key = $2',
    [input.screeningId, input.idempotencyKey],
  );
  if (!retry.rowCount) await enforceRateLimit(rateLimitIdentity, input.seats.length);
  const requestHash = canonicalRequestHash(input);

  return withTransaction(async (client) => {
    const screeningResult = await client.query<{
      id: string;
      title: string;
      starts_at: Date;
      seat_capacity: number;
      sales_enabled: boolean;
    }>(
      'SELECT id, title, starts_at, seat_capacity, sales_enabled FROM cinema_screenings WHERE id = $1 FOR UPDATE',
      [input.screeningId],
    );
    if (!screeningResult.rowCount || !screeningResult.rows[0].sales_enabled) {
      fail('A sessão não está disponível para reserva.', 'SCREENING_NOT_FOUND', 404);
    }
    const screening = screeningResult.rows[0];
    if (screening.starts_at.getTime() <= Date.now() + HOLD_MINUTES * 60_000) {
      fail('As reservas online encerraram para esta sessão.', 'SALES_CLOSED', 410);
    }

    await expireReservations(client, input.screeningId);

    const previous = await client.query<{
      id: string;
      request_hash: string;
      status: string;
      total_cents: number;
      expires_at: Date;
    }>(
      `SELECT id, request_hash, status, total_cents, expires_at
       FROM cinema_orders WHERE screening_id = $1 AND idempotency_key = $2 FOR UPDATE`,
      [input.screeningId, input.idempotencyKey],
    );
    if (previous.rowCount) {
      const order = previous.rows[0];
      if (order.request_hash.trim() !== requestHash) {
        fail('A chave de repetição já foi usada com dados diferentes.', 'IDEMPOTENCY_CONFLICT', 409);
      }
      if (order.status === 'expired' || order.status === 'cancelled') {
        fail('Esta pré-reserva expirou. Inicie uma nova reserva.', 'RESERVATION_EXPIRED', 410);
      }
      return {
        id: order.id,
        status: order.status,
        totalCents: order.total_cents,
        expiresAt: order.expires_at.toISOString(),
        reused: true,
      };
    }

    const seatCodes = input.seats.map((item) => item.seat);
    const seatResult = await client.query<{ seat_code: string; state: string }>(
      `SELECT seat_code, state FROM cinema_seats
       WHERE screening_id = $1 AND seat_code = ANY($2::TEXT[])
       FOR UPDATE`,
      [input.screeningId, seatCodes],
    );
    if (seatResult.rowCount !== seatCodes.length) {
      fail('Um ou mais assentos não pertencem a esta sessão.', 'INVALID_SEATS', 400);
    }
    if (seatResult.rows.some((seat) => seat.state !== 'available')) {
      fail('Um ou mais assentos já foram reservados. Atualize o mapa e escolha outros.', 'SEATS_UNAVAILABLE', 409, {
        unavailableSeats: unavailableSeatCodes(seatResult.rows.map((seat) => ({ seat: seat.seat_code, state: seat.state }))),
      });
    }

    const requestedHalfCount = input.seats.filter((item) => item.type === 'half').length;
    const halfCountResult = await client.query<{ count: string }>(
      `SELECT COUNT(*) FROM cinema_seats
       WHERE screening_id = $1 AND state IN ('held', 'sold') AND ticket_type = 'half'`,
      [input.screeningId],
    );
    if (!canRequestHalfTickets(screening.seat_capacity, Number(halfCountResult.rows[0].count), requestedHalfCount)) {
      fail('Não há quantidade de meia-entradas disponível para esta sessão.', 'HALF_QUOTA_EXCEEDED', 409);
    }

    const totalCents = input.seats.reduce(
      (total, item) => total + (item.type === 'half' ? HALF_PRICE_CENTS : FULL_PRICE_CENTS),
      0,
    );
    const orderId = randomUUID();
    const orderOrigin = deriveOrderSource(process.env.MEQE_ORDER_SOURCE, process.env.MEQE_IS_TEST);
    const created = await client.query<{ expires_at: Date }>(
      `INSERT INTO cinema_orders
        (id, idempotency_key, request_hash, screening_id, buyer_name, buyer_phone,
         buyer_email, data_notice_accepted_at, status, payment_method, total_cents, expires_at, user_id, source, is_test)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), 'held', 'counter', $8, NOW() + INTERVAL '15 minutes', $9, $10, $11)
       RETURNING expires_at`,
      [orderId, input.idempotencyKey, requestHash, input.screeningId, input.buyerName,
        input.buyerPhone, input.buyerEmail, totalCents, userId, orderOrigin.source, orderOrigin.isTest],
    );
    const expiresAt = created.rows[0].expires_at;

    for (const item of input.seats) {
      const priceCents = item.type === 'half' ? HALF_PRICE_CENTS : FULL_PRICE_CENTS;
      await client.query(
        `UPDATE cinema_seats
         SET state = 'held', reservation_order_id = $3, ticket_type = $4,
             price_cents = $5, half_confirmed_at = CASE WHEN $4 = 'half' THEN NOW() ELSE NULL END,
             hold_expires_at = $6
         WHERE screening_id = $1 AND seat_code = $2`,
        [input.screeningId, item.seat, orderId, item.type, priceCents, expiresAt],
      );
      await client.query(
        `INSERT INTO cinema_order_items
          (order_id, screening_id, seat_code, ticket_type, price_cents, half_confirmed_at)
         VALUES ($1, $2, $3, $4, $5, CASE WHEN $4 = 'half' THEN NOW() ELSE NULL END)`,
        [orderId, input.screeningId, item.seat, item.type, priceCents],
      );
    }

    return {
      id: orderId,
      status: 'held',
      title: screening.title,
      startsAt: screening.starts_at.toISOString(),
      totalCents,
      expiresAt: expiresAt.toISOString(),
      paymentMethod: 'counter',
      items: input.seats.map((item) => ({ seat: item.seat, type: item.type })),
      reused: false,
    };
  });
}

export async function getPublicOrder(orderId: string) {
  return withTransaction(async (client) => {
    const found = await client.query<{ screening_id: string }>(
      'SELECT screening_id FROM cinema_orders WHERE id = $1',
      [orderId],
    );
    if (!found.rowCount) fail('A reserva não foi encontrada.', 'ORDER_NOT_FOUND', 404);
    await expireReservations(client, found.rows[0].screening_id);

    const result = await client.query<{
      id: string;
      title: string;
      starts_at: Date;
      status: string;
      total_cents: number;
      expires_at: Date;
      paid_at: Date | null;
      items: Array<{ seat: string; type: TicketType; priceCents: number }>;
    }>(`
      SELECT orders.id, screening.title, screening.starts_at, orders.status,
        orders.total_cents, orders.expires_at, orders.paid_at,
        JSON_AGG(JSON_BUILD_OBJECT(
          'seat', item.seat_code,
          'type', item.ticket_type,
          'priceCents', item.price_cents
        ) ORDER BY item.seat_code) AS items
      FROM cinema_orders AS orders
      JOIN cinema_screenings AS screening ON screening.id = orders.screening_id
      JOIN cinema_order_items AS item ON item.order_id = orders.id
      WHERE orders.id = $1
      GROUP BY orders.id, screening.title, screening.starts_at
    `, [orderId]);
    const order = result.rows[0];
    return {
      id: order.id,
      title: order.title,
      startsAt: order.starts_at.toISOString(),
      status: order.status,
      totalCents: order.total_cents,
      expiresAt: order.expires_at.toISOString(),
      paidAt: order.paid_at?.toISOString() ?? null,
      items: order.items,
    };
  });
}

export async function getUserOrders(userId: string, limit = 20, offset = 0, status = 'all') {
  await expireReservationsOutsideTransaction();
  const capped = Number.isFinite(limit) && limit >= 1 ? Math.min(Math.floor(limit), 200) : 20;
  const skip = Number.isFinite(offset) && offset >= 0 ? Math.floor(offset) : 0;
  const statusFilter = ['held', 'paid', 'expired', 'cancelled'].includes(status) ? status : 'all';
  const statusValues: unknown[] = statusFilter === 'all' ? [] : [statusFilter];
  const statusWhere = statusFilter === 'all' ? '' : ' AND orders.status = $2';
  const [result, count, grouped] = await Promise.all([query<{
    id: string;
    screening_id: string;
    title: string;
    starts_at: Date;
    status: string;
    total_cents: number;
    expires_at: Date;
    paid_at: Date | null;
    checked_in_at: Date | null;
    items: Array<{ seat: string; type: TicketType; priceCents: number }>;
  }>(`
    SELECT orders.id, orders.screening_id, screening.title, screening.starts_at, orders.status,
      orders.total_cents, orders.expires_at, orders.paid_at, orders.checked_in_at,
      JSON_AGG(JSON_BUILD_OBJECT(
        'seat', item.seat_code,
        'type', item.ticket_type,
        'priceCents', item.price_cents
      ) ORDER BY item.seat_code) AS items
    FROM cinema_orders AS orders
    JOIN cinema_screenings AS screening ON screening.id = orders.screening_id
    JOIN cinema_order_items AS item ON item.order_id = orders.id
    WHERE orders.user_id = $1
  ` + statusWhere + `
    GROUP BY orders.id, screening.id
    ORDER BY orders.created_at DESC
    LIMIT $` + (2 + statusValues.length) + ` OFFSET $` + (3 + statusValues.length) + `
  `, [userId, ...statusValues, capped, skip]),
  query<{ count: string }>(
    'SELECT COUNT(*) FROM cinema_orders AS orders WHERE orders.user_id = $1' + statusWhere,
    [userId, ...statusValues],
  ),
  query<{ status: string; count: string }>(
    'SELECT status, COUNT(*) FROM cinema_orders WHERE user_id = $1 GROUP BY status',
    [userId],
  ),
  ]);
  return {
    orders: result.rows.map((order) => ({
      id: order.id,
      screeningId: order.screening_id,
      title: order.title,
      startsAt: order.starts_at.toISOString(),
      status: order.status,
      totalCents: order.total_cents,
      expiresAt: order.expires_at.toISOString(),
      paidAt: order.paid_at ? order.paid_at.toISOString() : null,
      checkedInAt: order.checked_in_at ? order.checked_in_at.toISOString() : null,
      items: order.items,
    })),
    total: Number(count.rows[0].count),
    counts: {
      all: grouped.rows.reduce((sum, row) => sum + Number(row.count), 0),
      held: Number(grouped.rows.find((row) => row.status === 'held')?.count ?? 0),
      paid: Number(grouped.rows.find((row) => row.status === 'paid')?.count ?? 0),
      expired: Number(grouped.rows.find((row) => row.status === 'expired')?.count ?? 0),
      cancelled: Number(grouped.rows.find((row) => row.status === 'cancelled')?.count ?? 0),
    },
  };
}

export interface AdminOrderFilters {
  query?: string;
  status?: 'all' | 'held' | 'paid';
  screeningId?: string;
  sort?: 'recent' | 'oldest' | 'value-desc' | 'value-asc' | 'status';
  from?: string;
  to?: string;
}

export async function getAdminOrders(limit = 100, offset = 0, filters: AdminOrderFilters = {}) {
  await expireReservationsOutsideTransaction();
  const capped = Number.isFinite(limit) && limit >= 1 ? Math.min(Math.floor(limit), 200) : 100;
  const skip = Number.isFinite(offset) && offset >= 0 ? Math.floor(offset) : 0;
  const term = (filters.query ?? '').trim().slice(0, 120);
  const status = filters.status === 'held' || filters.status === 'paid' ? filters.status : 'all';

  // Filtros que valem para a página e para as contagens (tudo menos o status).
  const baseValues: unknown[] = [];
  const baseConditions = ["orders.status IN ('held', 'paid')", "screening.starts_at > NOW() - INTERVAL '24 hours'"];
  if (term) {
    baseValues.push('%' + escapeLike(term) + '%');
    const position = baseValues.length;
    baseConditions.push(
      `(orders.buyer_name ILIKE $${position} OR orders.buyer_phone ILIKE $${position}` +
      ` OR COALESCE(orders.buyer_email, '') ILIKE $${position} OR orders.id::text ILIKE $${position}` +
      ` OR screening.title ILIKE $${position})`,
    );
  }
  const screeningFilter = (filters.screeningId ?? '').trim().slice(0, 40);
  if (screeningFilter) {
    baseValues.push(screeningFilter);
    baseConditions.push('orders.screening_id = $' + baseValues.length);
  }
  if (filters.from) {
    const start = spDayStart(filters.from);
    if (!start) fail('Data inválida. Use AAAA-MM-DD.', 'INVALID_REQUEST', 400);
    baseValues.push(start);
    baseConditions.push('screening.starts_at >= $' + baseValues.length);
  }
  if (filters.to) {
    const end = spNextDayStart(filters.to);
    if (!end) fail('Data inválida. Use AAAA-MM-DD.', 'INVALID_REQUEST', 400);
    baseValues.push(end);
    baseConditions.push('screening.starts_at < $' + baseValues.length);
  }

  const values: unknown[] = [...baseValues];
  const conditions = [...baseConditions];
  if (status !== 'all') {
    values.push(status);
    conditions.push('orders.status = $' + values.length);
  }
  const where = ' WHERE ' + conditions.join(' AND ');
  const baseWhere = ' WHERE ' + baseConditions.join(' AND ');

  const sort = filters.sort ?? 'recent';
  const orderBy =
    sort === 'oldest' ? ' ORDER BY screening.starts_at ASC, orders.created_at DESC'
    : sort === 'value-desc' ? ' ORDER BY orders.total_cents DESC, screening.starts_at DESC'
    : sort === 'value-asc' ? ' ORDER BY orders.total_cents ASC, screening.starts_at DESC'
    : sort === 'status' ? ' ORDER BY orders.status ASC, screening.starts_at ASC'
    : ' ORDER BY screening.starts_at DESC, orders.created_at DESC';

  const [result, count, screenList, grouped] = await Promise.all([query<{
    id: string;
    screening_id: string;
    title: string;
    starts_at: Date;
    buyer_name: string;
    buyer_phone: string;
    buyer_email: string | null;
    status: string;
    total_cents: number;
    expires_at: Date;
    paid_at: Date | null;
    checked_in_at: Date | null;
    items: Array<{ seat: string; type: TicketType; priceCents: number }>;
  }>(`
    SELECT orders.id, orders.screening_id, screening.title, screening.starts_at,
      orders.buyer_name, orders.buyer_phone, orders.buyer_email, orders.status,
      orders.total_cents, orders.expires_at, orders.paid_at, orders.checked_in_at,
      JSON_AGG(JSON_BUILD_OBJECT(
        'seat', item.seat_code,
        'type', item.ticket_type,
        'priceCents', item.price_cents
      ) ORDER BY item.seat_code) AS items
    FROM cinema_orders AS orders
    JOIN cinema_screenings AS screening ON screening.id = orders.screening_id
    JOIN cinema_order_items AS item ON item.order_id = orders.id
  ` + where + `
    GROUP BY orders.id, screening.id` + orderBy + `
    LIMIT $` + (values.length + 1) + ` OFFSET $` + (values.length + 2) + `
  `, [...values, capped, skip]),
  query<{ count: string }>(
    'SELECT COUNT(*) FROM cinema_orders AS orders' +
      ' JOIN cinema_screenings AS screening ON screening.id = orders.screening_id' + where,
    values,
  ),
  // Sessões com pedidos na janela: inclui sessões que já começaram (check-in na portaria).
  query<{ id: string; title: string; starts_at: Date }>(
    `SELECT DISTINCT screening.id, screening.title, screening.starts_at
     FROM cinema_orders AS orders
     JOIN cinema_screenings AS screening ON screening.id = orders.screening_id
     WHERE orders.status IN ('held', 'paid')
       AND screening.starts_at > NOW() - INTERVAL '24 hours'
     ORDER BY screening.starts_at DESC`,
  ),
  // Contagens por status com os filtros atuais, exceto o próprio status (para os chips).
  query<{ status: string; count: string }>(
    'SELECT orders.status, COUNT(*) FROM cinema_orders AS orders' +
      ' JOIN cinema_screenings AS screening ON screening.id = orders.screening_id' + baseWhere +
      ' GROUP BY orders.status',
    baseValues,
  ),
  ]);
  return {
    orders: result.rows.map((order) => ({
      id: order.id,
      screeningId: order.screening_id,
      title: order.title,
      startsAt: order.starts_at.toISOString(),
      buyer: { name: order.buyer_name, phone: order.buyer_phone, email: order.buyer_email },
      status: order.status,
      totalCents: order.total_cents,
      expiresAt: order.expires_at.toISOString(),
      paidAt: order.paid_at ? order.paid_at.toISOString() : null,
      checkedInAt: order.checked_in_at ? order.checked_in_at.toISOString() : null,
      items: order.items,
    })),
    total: Number(count.rows[0].count),
    screenings: screenList.rows.map((row) => ({
      id: row.id,
      title: row.title,
      startsAt: row.starts_at.toISOString(),
    })),
    counts: summarizeOrderCounts(grouped.rows),
  };
}

async function expireReservationsOutsideTransaction(): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  let releaseError: Error | undefined;
  try {
    await client.query('BEGIN');
    await expireReservations(client);
    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      releaseError = rollbackError instanceof Error ? rollbackError : new Error('PostgreSQL rollback failed.');
    }
    throw error;
  } finally {
    client.release(releaseError);
  }
}

/** Cancela uma pré-reserva ativa e devolve os assentos ao mapa. */
async function releaseHeldOrder(client: PoolClient, orderId: string): Promise<void> {
  await client.query("UPDATE cinema_orders SET status = 'cancelled' WHERE id = $1", [orderId]);
  await client.query(
    `UPDATE cinema_seats
     SET state = 'available', reservation_order_id = NULL, ticket_type = NULL,
         price_cents = NULL, half_confirmed_at = NULL, hold_expires_at = NULL
     WHERE reservation_order_id = $1 AND state = 'held'`,
    [orderId],
  );
}

/** O próprio cliente cancela uma pré-reserva aguardando pagamento da sua conta. */
export async function cancelUserOrder(userId: string, orderId: string) {
  return withTransaction(async (client) => {
    const found = await client.query<{ screening_id: string }>(
      'SELECT screening_id FROM cinema_orders WHERE id = $1 AND user_id = $2',
      [orderId, userId],
    );
    if (!found.rowCount) fail('A reserva não foi encontrada na sua conta.', 'ORDER_NOT_FOUND', 404);

    await expireReservations(client, found.rows[0].screening_id);
    const current = await client.query<{ status: string; expires_at: Date }>(
      'SELECT status, expires_at FROM cinema_orders WHERE id = $1 FOR UPDATE',
      [orderId],
    );
    const order = current.rows[0];
    if (!order || order.status !== 'held' || order.expires_at.getTime() <= Date.now()) {
      fail('A reserva não está mais ativa.', 'RESERVATION_NOT_ACTIVE', 409);
    }

    await releaseHeldOrder(client, orderId);
    return { id: orderId, status: 'cancelled' };
  });
}

export async function settleOrder(
  orderId: string,
  action: 'mark-paid' | 'cancel' | 'check-in',
  verifiedHalfSeats: string[],
) {
  return withTransaction(async (client) => {
    const screeningLookup = await client.query<{ screening_id: string }>(
      'SELECT screening_id FROM cinema_orders WHERE id = $1',
      [orderId],
    );
    if (!screeningLookup.rowCount) fail('A reserva não foi encontrada.', 'ORDER_NOT_FOUND', 404);
    await client.query('SELECT id FROM cinema_screenings WHERE id = $1 FOR UPDATE', [screeningLookup.rows[0].screening_id]);

    const result = await client.query<{
      screening_id: string;
      status: string;
      expires_at: Date;
      checked_in_at: Date | null;
    }>(
      'SELECT screening_id, status, expires_at, checked_in_at FROM cinema_orders WHERE id = $1 FOR UPDATE',
      [orderId],
    );
    if (!result.rowCount) fail('A reserva não foi encontrada.', 'ORDER_NOT_FOUND', 404);
    const order = result.rows[0];
    await expireReservations(client, order.screening_id);

    if (action === 'check-in') {
      if (order.status !== 'paid') fail('O pedido ainda não foi pago.', 'ORDER_NOT_PAID', 409);
      if (order.checked_in_at) fail('Este ingresso já foi retirado.', 'ALREADY_CHECKED_IN', 409);
      const checked = await client.query<{ checked_in_at: Date }>(
        'UPDATE cinema_orders SET checked_in_at = NOW() WHERE id = $1 RETURNING checked_in_at',
        [orderId],
      );
      return { id: orderId, status: 'checked-in', checkedInAt: checked.rows[0].checked_in_at.toISOString() };
    }

    if (order.status === 'paid' && action === 'mark-paid') return { id: orderId, status: 'paid' };
    if (order.status !== 'held' || order.expires_at.getTime() <= Date.now()) {
      fail('A reserva não está mais ativa.', 'RESERVATION_NOT_ACTIVE', 409);
    }

    if (action === 'cancel') {
      await releaseHeldOrder(client, orderId);
      return { id: orderId, status: 'cancelled' };
    }

    const halfResult = await client.query<{ seat_code: string }>(
      "SELECT seat_code FROM cinema_order_items WHERE order_id = $1 AND ticket_type = 'half' ORDER BY seat_code",
      [orderId],
    );
    const expected = halfResult.rows.map((row) => row.seat_code).sort();
    const supplied = [...new Set(verifiedHalfSeats)].sort();
    if (expected.length !== supplied.length || expected.some((seat, index) => seat !== supplied[index])) {
      fail('Confirme documentalmente cada meia-entrada antes de concluir o pagamento.', 'HALF_PROOF_REQUIRED', 409);
    }

    await client.query(
      "UPDATE cinema_orders SET status = 'paid', paid_at = NOW() WHERE id = $1",
      [orderId],
    );
    await client.query(
      `UPDATE cinema_seats SET state = 'sold', hold_expires_at = NULL
       WHERE reservation_order_id = $1 AND state = 'held'`,
      [orderId],
    );
    return { id: orderId, status: 'paid' };
  });
}
