import { PGlite } from '@electric-sql/pglite';
const db = new PGlite(process.argv[2]);
try {
  const sql = `
    WITH per_order AS (
      SELECT orders.screening_id, orders.total_cents, orders.checked_in_at,
        COUNT(item.order_id) AS items
      FROM cinema_orders AS orders
      LEFT JOIN cinema_order_items AS item ON item.order_id = orders.id
      WHERE orders.status = 'paid'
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
    ORDER BY screening.starts_at ASC, screening.id ASC`;
  const res = await db.query(sql);
  const totals = await db.query("SELECT COUNT(*) AS screenings_total, COUNT(*) FILTER (WHERE starts_at <= NOW() - INTERVAL '2 hours') AS mature FROM cinema_screenings");
  const now = await db.query("SELECT NOW() AS now_utc");
  console.log(JSON.stringify({ now: now.rows[0].now_utc, totals: totals.rows[0], rows: res.rows }, null, 1));
} finally { await db.close(); }
