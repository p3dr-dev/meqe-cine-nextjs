/** Escapa curingas de LIKE/ILIKE para que a busca case com o texto literal. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => '\\' + char);
}
