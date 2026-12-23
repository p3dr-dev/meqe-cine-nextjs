/** Datas de calendário no fuso de São Paulo, sem depender do fuso do servidor. */

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDay(day: string): Date | null {
  const match = DAY.exec(day.trim());
  if (!match) return null;
  const [year, month, date] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(Date.UTC(year, month - 1, date));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== date) return null;
  return probe;
}

/** Início do dia (00:00 em São Paulo) como timestamp com offset; null para data inválida. */
export function spDayStart(day: string): string | null {
  const parsed = parseDay(day);
  return parsed ? parsed.toISOString().slice(0, 10) + 'T00:00:00-03:00' : null;
}

/** Início do dia seguinte (fim exclusivo do dia) como timestamp com offset; null para data inválida. */
export function spNextDayStart(day: string): string | null {
  const parsed = parseDay(day);
  return parsed ? new Date(parsed.getTime() + 86_400_000).toISOString().slice(0, 10) + 'T00:00:00-03:00' : null;
}
