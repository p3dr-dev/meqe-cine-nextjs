/** Lista de reservas salvas no aparelho do cliente (localStorage), pura e testável. */

export const SAVED_ORDERS_KEY = 'meqe-cine-orders';
export const MAX_SAVED_ORDERS = 20;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function readSavedOrders(storage: StorageLike): string[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(SAVED_ORDERS_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function writeSavedOrders(storage: StorageLike, ids: string[]): void {
  storage.setItem(SAVED_ORDERS_KEY, JSON.stringify(ids.slice(0, MAX_SAVED_ORDERS)));
}

/** Guarda uma reserva no topo, sem duplicar e com limite de itens. */
export function rememberOrder(storage: StorageLike, id: string): string[] {
  const next = [id, ...readSavedOrders(storage).filter((item) => item !== id)].slice(0, MAX_SAVED_ORDERS);
  writeSavedOrders(storage, next);
  return next;
}

export function forgetOrder(storage: StorageLike, id: string): string[] {
  const next = readSavedOrders(storage).filter((item) => item !== id);
  writeSavedOrders(storage, next);
  return next;
}

export function clearSavedOrders(storage: StorageLike): void {
  storage.removeItem(SAVED_ORDERS_KEY);
}

export interface SavedOrderSummary {
  id: string;
  title: string;
  status: string;
  totalCents: number;
  startsAt: string;
}

export interface SavedOrderEntry {
  id: string;
  /** null quando a consulta ao servidor falhou (reserva apagada, código errado ou rede). */
  order: SavedOrderSummary | null;
}

/**
 * Junta os ids salvos com o resultado das consultas (mesma ordem).
 * Uma consulta que falhou vira uma entrada visível "não encontrada" em vez de sumir da lista.
 */
export function mergeSavedOrders(
  ids: ReadonlyArray<string>,
  results: ReadonlyArray<PromiseSettledResult<SavedOrderSummary>>,
): SavedOrderEntry[] {
  return ids.map((id, index) => {
    const result = results[index];
    return { id, order: result?.status === 'fulfilled' ? result.value : null };
  });
}
