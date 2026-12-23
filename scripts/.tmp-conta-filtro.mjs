import pg from 'pg';
const BASE = 'http://localhost:3000';
const TOKEN = process.env.CINEMA_ADMIN_TOKEN;
const admin = { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' };

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
await pool.query('DELETE FROM cinema_reservation_rate_limits');
await pool.end();

const email = 'conta.filtro.' + Date.now() + '@example.com';
const senha = 'senha-filtro-123';
const json = { 'Content-Type': 'application/json', Origin: BASE };

const cadastro = await fetch(BASE + '/api/auth/cadastro', { method: 'POST', headers: json, body: JSON.stringify({ name: 'Conta Filtro', email, password: senha }) });
const cookie = (cadastro.headers.get('set-cookie') ?? '').match(/meqe_user=[^;]+/)?.[0] ?? '';

const sessoes = await (await fetch(BASE + '/api/sessoes')).json();
const screening = sessoes.screenings[0];
const mapa = await (await fetch(BASE + '/api/sessoes/' + screening.id + '/assentos')).json();
const livres = mapa.seats.filter((s) => s.available).slice(0, 2).map((s) => s.seat);

async function reservar(seat) {
  return fetch(BASE + '/api/pedidos', {
    method: 'POST',
    headers: { ...json, 'Idempotency-Key': crypto.randomUUID(), Cookie: cookie },
    body: JSON.stringify({ screeningId: screening.id, seats: [{ seat, type: 'full', halfConfirmed: false }], buyer: { name: 'Conta Filtro', phone: '14999999999' }, dataNoticeAccepted: true }),
  }).then((r) => r.json());
}
const pago = await reservar(livres[0]);
const cancelado = await reservar(livres[1]);
await fetch(BASE + '/api/admin/pedidos/' + pago.id, { method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'mark-paid', verifiedHalfSeats: [] }) });
await fetch(BASE + '/api/admin/pedidos/' + cancelado.id, { method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel' }) });

console.log(JSON.stringify({ email, senha, pago: pago.id, cancelado: cancelado.id, sessao: screening.id }));
