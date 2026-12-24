// Contagens por tabela do banco ativo (somente leitura) - útil para validar restore.
import pg from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL não está definida. Rode com o banco local ativo (npm run dev ou start:local).');
  process.exit(1);
}
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 5_000 });
try {
  const tables = await pool.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename");
  const counts = {};
  for (const { tablename } of tables.rows) {
    const result = await pool.query('SELECT COUNT(*)::int AS n FROM "' + tablename + '"');
    counts[tablename] = result.rows[0].n;
  }
  const migrations = await pool.query('SELECT name FROM cinema_schema_migrations ORDER BY name');
  console.log(JSON.stringify({ capturedAt: new Date().toISOString(), migrations: migrations.rows.map((row) => row.name), counts }, null, 2));
} finally {
  await pool.end();
}