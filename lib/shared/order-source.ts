/** Origem do pedido derivada SEMPRE no servidor (P1-9): o payload do cliente nunca influencia.
 *  Env: MEQE_ORDER_SOURCE (validada contra o enum; invalida volta para 'web') e MEQE_IS_TEST=1
 *  forcam teste; e2e/seed nascem teste por definicao; import segue apenas a flag do lote. */
export const ORDER_SOURCES = ['web', 'box_office', 'e2e', 'seed', 'import', 'unknown'] as const;
export type OrderSource = (typeof ORDER_SOURCES)[number];

export interface OrderOrigin {
  source: OrderSource;
  isTest: boolean;
}

export function deriveOrderSource(envSource: string | undefined, envIsTest: string | undefined): OrderOrigin {
  const source: OrderSource = (ORDER_SOURCES as readonly string[]).includes(envSource ?? '')
    ? (envSource as OrderSource)
    : 'web';
  return {
    source,
    isTest: envIsTest === '1' || source === 'e2e' || source === 'seed',
  };
}
