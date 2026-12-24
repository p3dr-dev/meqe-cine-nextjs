/** Cliente de medição first-party (G-01, EVENT-CONTRACT §8): allowlist por evento,
 *  DNT=1 não envia, corpo <=1 KB, sendBeacon com fallback fetch keepalive. Nunca lança. */

const ALLOWED = {
  page_view: ['referrer_group'],
  screening_click: ['screening_id', 'available_seats'],
  seat_select: ['screening_id', 'seat_count'],
  seats_continue: ['screening_id', 'seat_count'],
  tickets_continue: ['screening_id', 'seat_count', 'half_count', 'total_cents'],
  checkout_submit: ['screening_id', 'seat_count', 'total_cents'],
  reservation_created: ['screening_id', 'total_cents'],
  reservation_error: ['screening_id', 'error_code'],
  reservation_view: ['status'],
  pwa_install: [],
} as const;

export type GrowthEventName = keyof typeof ALLOWED;
type GrowthPropValue = string | number | boolean;

export function track(name: GrowthEventName, props: Record<string, GrowthPropValue> = {}): void {
  try {
    if (typeof navigator === 'undefined') return;
    if (navigator.doNotTrack === '1') return;
    const allowed: readonly string[] = ALLOWED[name];
    const safe = Object.fromEntries(Object.entries(props).filter(([key]) => allowed.includes(key)));
    const body = JSON.stringify({ name, path: location.pathname, props: safe });
    if (new TextEncoder().encode(body).length > 1024) return;
    const blob = new Blob([body], { type: 'application/json' });
    if (navigator.sendBeacon?.('/api/eventos', blob)) return;
    void fetch('/api/eventos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => undefined);
  } catch {
    // medição nunca quebra a página
  }
}
