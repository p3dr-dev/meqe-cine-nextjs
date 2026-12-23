import pg from 'pg';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// O PGlite local expõe um socket único: conexões externas podem ser resetadas
// enquanto o servidor web também usa o banco. Reabre e tenta de novo.
export async function withDatabase(work) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL não está definida. Rode com o banco local ativo (npm run dev ou start:local).');
    process.exit(1);
  }
  for (let attempt = 1; ; attempt += 1) {
    const db = new pg.Pool({ connectionString, max: 1 });
    try {
      return await work(db);
    } catch (error) {
      if (attempt >= 5 || !String(error).includes('ECONNRESET')) throw error;
      await sleep(1000 * 2 ** (attempt - 1));
    } finally {
      await db.end();
    }
  }
}
