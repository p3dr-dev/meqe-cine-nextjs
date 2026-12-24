/** Validador puro dos eventos anonimos do funil (G-01): o servidor RECONSTROI o evento
 *  a partir da allowlist; nada do JSON cru do cliente e gravado. Sem PII, sem cookie (RF-2/RF-3). */

export const GROWTH_EVENT_MAX_BODY_BYTES = 1024;
export const GROWTH_EVENT_MAX_PROPS_BYTES = 512;

export type GrowthPropValue = string | number | boolean;
export interface GrowthEvent {
  name: string;
  path: string;
  props: Record<string, GrowthPropValue>;
}

type PropRule =
  | { kind: 'screening_id' }
  | { kind: 'int'; min: number; max: number }
  | { kind: 'enum'; values: readonly string[] };

const SCREENING_ID = { kind: 'screening_id' } as const;
const ERROR_CODES = [
  'INVALID_REQUEST', 'INVALID_SEATS', 'SEATS_UNAVAILABLE', 'HALF_QUOTA_EXCEEDED',
  'SALES_CLOSED', 'RESERVATION_EXPIRED', 'RATE_LIMITED', 'APP_NOT_CONFIGURED', 'NETWORK', 'UNKNOWN',
] as const;

/** Allowlist do EVENT-CONTRACT secao 4: evento -> props permitidas com tipo/faixa/enum. */
export const GROWTH_EVENT_PROPS: Record<string, Record<string, PropRule>> = {
  page_view: { referrer_group: { kind: 'enum', values: ['direct', 'social', 'organic', 'internal'] } },
  screening_click: { screening_id: SCREENING_ID, available_seats: { kind: 'int', min: 0, max: 1000 } },
  seat_select: { screening_id: SCREENING_ID, seat_count: { kind: 'int', min: 0, max: 10 } },
  seats_continue: { screening_id: SCREENING_ID, seat_count: { kind: 'int', min: 1, max: 10 } },
  tickets_continue: {
    screening_id: SCREENING_ID,
    seat_count: { kind: 'int', min: 1, max: 10 },
    half_count: { kind: 'int', min: 0, max: 10 },
    total_cents: { kind: 'int', min: 0, max: 40000 },
  },
  checkout_submit: {
    screening_id: SCREENING_ID,
    seat_count: { kind: 'int', min: 1, max: 10 },
    total_cents: { kind: 'int', min: 0, max: 40000 },
  },
  reservation_created: { screening_id: SCREENING_ID, total_cents: { kind: 'int', min: 0, max: 40000 } },
  reservation_error: { screening_id: SCREENING_ID, error_code: { kind: 'enum', values: ERROR_CODES } },
  reservation_view: { status: { kind: 'enum', values: ['held', 'paid', 'expired', 'cancelled'] } },
  pwa_install: {},
};

/** Conjunto estrito dos 10 nomes do contrato: a validacao usa Set.has (nunca o indice do objeto,
 *  onde '__proto__'/'constructor'/'toString' herdariam membros truthy do prototipo). */
export const GROWTH_EVENT_NAMES = new Set(Object.keys(GROWTH_EVENT_PROPS));

/** Chaves cuja presenca em props rejeita o evento inteiro (nunca aceitas nem descartadas em silencio). */
export const DANGEROUS_PROP_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'toString']);

const SCREENING_ID_PATTERN = /^\d{2}-\d{2}-\d{4}-\d{2}h\d{2}$/;
const EXACT_PATHS = new Set(['/', '/reserva', '/entrar', '/conta', '/meia-entrada', '/privacidade']);

/** Grava so o template da rota (secao 5 do contrato): o segmento real e a query nunca sao aceitos. */
export function normalizeGrowthPath(value: unknown): string {
  if (typeof value !== 'string') return 'other';
  const clean = value.split('?')[0].split('#')[0];
  if (EXACT_PATHS.has(clean)) return clean;
  const session = clean.match(/^\/sessao\/[^/]+\/(assentos|ingressos|checkout)$/);
  if (session) return '/sessao/:id/' + session[1];
  if (/^\/reserva\/[^/]+$/.test(clean)) return '/reserva/:id';
  return 'other';
}

function propIsValid(rule: PropRule, value: unknown): value is GrowthPropValue {
  if (rule.kind === 'screening_id') return typeof value === 'string' && SCREENING_ID_PATTERN.test(value);
  if (rule.kind === 'int') return typeof value === 'number' && Number.isInteger(value) && value >= rule.min && value <= rule.max;
  return typeof value === 'string' && rule.values.includes(value);
}

/** Reconstroi o evento aceito ou devolve null (descartar em silencio; a rota responde 204 sempre).
 *  Prop desconhecida ou invalida e descartada sem perder o evento; nome fora da allowlist descarta o evento. */
export function validateGrowthEvent(input: unknown): GrowthEvent | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const body = input as Record<string, unknown>;
  if (typeof body.name !== 'string') return null;
  if (!GROWTH_EVENT_NAMES.has(body.name)) return null;
  const allowed = GROWTH_EVENT_PROPS[body.name];
  let rawProps: Record<string, unknown> = {};
  if (body.props !== undefined) {
    if (!body.props || typeof body.props !== 'object' || Array.isArray(body.props)) return null;
    rawProps = body.props as Record<string, unknown>;
    if (Object.keys(rawProps).some((key) => DANGEROUS_PROP_KEYS.has(key))) return null;
  }
  // Objeto plano montado chave-a-chave SOMENTE pelas constantes da allowlist acima:
  // a chave nunca vem do cliente, logo nenhuma atribuicao toca o prototipo.
  const props: Record<string, GrowthPropValue> = {};
  for (const [key, rule] of Object.entries(allowed)) {
    if (!(key in rawProps)) continue;
    const value = rawProps[key];
    if (propIsValid(rule, value)) props[key] = value;
  }
  if (new TextEncoder().encode(JSON.stringify(props)).length > GROWTH_EVENT_MAX_PROPS_BYTES) return null;
  return { name: body.name, path: normalizeGrowthPath(body.path), props };
}

/** is_test e sempre server-side (GT-SEC-01 condicao 4): ambiente nao-producao ou flag explicita do servidor. */
export function growthEventIsTest(nodeEnv: string | undefined, explicitFlag: string | undefined): boolean {
  return nodeEnv !== 'production' || explicitFlag === '1';
}
