/**
 * Realinha as sequências de colunas serial/identity após um restore que reinseiru
 * linhas com ids explícitos (TRUNCATE ... RESTART IDENTITY + INSERT de ids).
 * Sem isso o próximo INSERT sem id colide com uma chave já restaurada.
 */
export async function realignSequences(db) {
  const serials = await db.query(
    "SELECT table_name, column_name, pg_get_serial_sequence(quote_ident(table_name), column_name) AS seq" +
    " FROM information_schema.columns" +
    " WHERE table_schema = 'public' AND column_default LIKE 'nextval%'",
  );
  for (const { table_name, column_name, seq } of serials.rows) {
    await db.query(
      'SELECT setval($1, COALESCE((SELECT MAX("' + column_name + '") FROM "' + table_name + '"), 1), (SELECT COUNT(*) FROM "' + table_name + '") > 0)',
      [seq],
    );
  }
  return serials.rows.length;
}
