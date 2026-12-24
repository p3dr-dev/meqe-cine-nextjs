# Contrato de eventos de Growth (G-01) - Backend/Frontend/Dados

- **Autor:** Growth/SEO
- **Status:** aprovado pelo CEO em 2026-12-23 (medição first-party, sem PII).
- **Substitui:** seções 2-4 de `MEASUREMENT-SPEC.md` em caso de conflito.
- **Donos:** Backend (endpoint + tabela), Frontend (cliente + painel), Dados (consultas + painel), Growth (taxonomia + aceite).

## 1. Princípios invioláveis

1. Sem PII: nada de nome, telefone, e-mail, IP, user agent, cookie, fingerprint, id de pedido ou texto livre.
2. Sem cookie e sem rastreamento entre sites: cada evento é independente e anônimo.
3. `navigator.doNotTrack === '1'` → nenhum evento é enviado.
4. Falha de evento nunca quebra a experiência: `track()` não lança, não bloqueia e não é aguardado.
5. O servidor normaliza tudo o que armazena; o cliente não decide o que fica gravado.
6. Agregados com menos de 5 eventos por célula não aparecem no painel.

## 2. Transporte

- `POST /api/eventos`, same-origin, `Content-Type: application/json` (via `Blob` no `sendBeacon`) ou `text/plain` (string no beacon).
- Corpo máximo: **1 KB** (413 se passar).
- Sem query string, sem cookies.
- Respostas sempre sem corpo:
  - `204` evento aceito (mesmo que uma prop inválida tenha sido descartada);
  - `400` JSON malformado, nome desconhecido ou `props` não-objeto;
  - `403` origem diferente da configurada;
  - `405` método diferente de POST;
  - `413` corpo grande;
  - `429` rate limit;
  - `503` proteção/ambiente não configurado (mesmo critério das reservas).
- O servidor nunca faz log do corpo recebido.

## 3. Corpo do evento

```json
{ "name": "screening_click", "path": "/", "props": { "screening_id": "04-02-2027-22h11", "available_seats": 8 } }
```

- `name`: obrigatório, string exata da allowlist.
- `path`: opcional; o servidor **ignora o valor cru** e grava a rota normalizada (seção 5).
- `props`: opcional; objeto raso (sem arrays/objetos aninhados), máximo 8 chaves e 512 bytes.

## 4. Allowlist e props permitidas

| Evento | Props permitidas | Regra |
|---|---|---|
| `page_view` | `referrer_group` | enum `direct`, `social`, `organic`, `internal` |
| `screening_click` | `screening_id`, `available_seats` | id público; inteiro 0..1000 |
| `seat_select` | `screening_id`, `seat_count` | inteiro 0..10 |
| `seats_continue` | `screening_id`, `seat_count` | inteiro 1..10 |
| `tickets_continue` | `screening_id`, `seat_count`, `half_count`, `total_cents` | 1..10; 0..10; 0..40000 |
| `checkout_submit` | `screening_id`, `seat_count`, `total_cents` | 1..10; 0..40000 |
| `reservation_created` | `screening_id`, `total_cents` | 0..40000 |
| `reservation_error` | `screening_id`, `error_code` | enum da seção 6 |
| `reservation_view` | `status` | enum `held`, `paid`, `expired`, `cancelled` |
| `pwa_install` | - | - |

- `screening_id`: `^[0-9]{2}-[0-9]{2}-[0-9]{4}-[0-9]{2}h[0-9]{2}$` (ex.: `04-02-2027-22h11`).
- Prop desconhecida é **descartada**; prop conhecida com tipo/faixa inválida também é descartada (o evento é mantido para não perder a etapa).
- `name` fora da allowlist → 400.

## 5. Normalização de rota (anti-PII)

O servidor mapeia o `path` recebido para um template fixo; `:id` nunca é gravado:

| Recebido | Gravado |
|---|---|
| `/` | `/` |
| `/reserva` | `/reserva` |
| `/entrar`, `/conta`, `/meia-entrada`, `/privacidade` | o próprio |
| `/sessao/<qualquer>/assentos` | `/sessao/:id/assentos` |
| `/sessao/<qualquer>/ingressos` | `/sessao/:id/ingressos` |
| `/sessao/<qualquer>/checkout` | `/sessao/:id/checkout` |
| `/reserva/<uuid>` | `/reserva/:id` |
| qualquer outra rota | `other` |

- `/admin` não é instrumentado no cliente; se chegar, vira `other`.
- O UUID do pedido nunca é gravado, nem em `path` nem em `props`.

## 6. Códigos de erro

`error_code` é sempre um destes (mapeado no cliente a partir da mensagem/código da API):

`INVALID_REQUEST`, `INVALID_SEATS`, `SEATS_UNAVAILABLE`, `HALF_QUOTA_EXCEEDED`, `SALES_CLOSED`, `RESERVATION_EXPIRED`, `RATE_LIMITED`, `APP_NOT_CONFIGURED`, `NETWORK`, `UNKNOWN`.

## 7. Armazenamento (Backend)

```sql
CREATE TABLE IF NOT EXISTS cinema_growth_events (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT 'other',
  props JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS cinema_growth_events_created_idx ON cinema_growth_events (created_at);
CREATE INDEX IF NOT EXISTS cinema_growth_events_name_created_idx ON cinema_growth_events (name, created_at);

CREATE TABLE IF NOT EXISTS cinema_growth_event_rate_limits (
  ip_hash TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  event_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, window_start)
);
```

- Rate limit: 60 eventos / 15 min por hash HMAC da origem (mesmo `getRateLimitIdentity`), janela alinhada como nas reservas; linhas com mais de 24h são apagadas.
- Retenção: apagar eventos com mais de **90 dias** na própria inserção.
- Nenhuma FK, nenhuma coluna de identidade, nenhuma ligação com `cinema_orders` ou `cinema_users`.

## 8. Cliente (Frontend)

`lib/shared/track.ts`:

```ts
const ALLOWED = { page_view: ['referrer_group'], screening_click: ['screening_id', 'available_seats'], /* ... */ } as const;

export function track(name: keyof typeof ALLOWED, props: Record<string, string | number | boolean> = {}) {
  try {
    if (navigator.doNotTrack === '1') return;
    const safe = Object.fromEntries(Object.entries(props).filter(([key]) => ALLOWED[name].includes(key)));
    const body = JSON.stringify({ name, path: location.pathname, props: safe });
    if (body.length > 1024) return;
    const blob = new Blob([body], { type: 'application/json' });
    if (navigator.sendBeacon?.('/api/eventos', blob)) return;
    void fetch('/api/eventos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => undefined);
  } catch {
    // medição nunca quebra a página
  }
}
```

Pontos de disparo:

| Arquivo | Evento |
|---|---|
| componente cliente no layout | `page_view` com `referrer_group` |
| `app/page.tsx` (link de sessão) | `screening_click` |
| `components/SeatPicker.tsx` | `seat_select` ao alternar; `seats_continue` no Continuar |
| `components/TicketChooser.tsx` | `tickets_continue` no Continuar |
| `components/CheckoutForm.tsx` | `checkout_submit` antes do POST; `reservation_created` no sucesso; `reservation_error` na falha |
| `components/OrderStatus.tsx` | `reservation_view` quando a reserva carrega |
| `components/InstallPrompt.tsx` / registro do SW | `pwa_install` no evento `appinstalled` |

- `referrer_group`: domínio de busca → `organic`; Instagram/Facebook/WhatsApp → `social`; mesmo host → `internal`; vazio → `direct`; resto → `direct`.
- Nunca enviar `order.id`, nome, telefone, e-mail, assentos individuais ou texto digitado.

## 9. Backend - esboço

```ts
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const raw = await readBodyLimited(request, 1024);            // 413
  let body: unknown;
  try { body = JSON.parse(await raw.text()); } catch { return new Response(null, { status: 400 }); }
  const event = parseGrowthEvent(body);                        // null → 400
  if (!event) return new Response(null, { status: 400 });
  try { assertSameOrigin(request); } catch { return new Response(null, { status: 403 }); }
  const identity = getRateLimitIdentity(request);              // 503 se não configurado
  if (!(await consumeEventQuota(identity))) return new Response(null, { status: 429 });
  await query('INSERT INTO cinema_growth_events (name, path, props) VALUES ($1, $2, $3)', [event.name, event.path, JSON.stringify(event.props)]);
  return new Response(null, { status: 204 });
}
```

- `parseGrowthEvent`: valida nome, normaliza rota e sanitiza props (seção 4/5).
- Reaproveitar `getRateLimitIdentity` e `assertSameOrigin` de `lib/server/security.ts`; a tabela de rate limit é própria para não misturar com reservas.
- Testes de Frontend/QA: `tests/growth-events.test.ts` (validador e normalização) e fluxo E2E de compra.

## 10. Painel (Dados)

`GET /api/admin/funil?periodo=today|week|all` (auth de admin, mesmo padrão de `/api/admin/resumo`):

```json
{
  "period": "week",
  "steps": { "page_view_home": 120, "screening_click": 40, "seats_continue": 25, "tickets_continue": 18, "checkout_submit": 12, "reservation_created": 10 },
  "reconciliation": { "eventsCreated": 10, "ordersCreated": 10, "diffPct": 0 },
  "orders": { "held": 3, "paid": 6, "expired": 1, "cancelled": 0 }
}
```

Consultas base:

```sql
-- funil por dia
SELECT to_char(created_at AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS dia,
  COUNT(*) FILTER (WHERE name = 'page_view' AND path = '/') AS home_views,
  COUNT(*) FILTER (WHERE name = 'screening_click') AS sessao_cliques,
  COUNT(*) FILTER (WHERE name = 'seats_continue') AS assentos_ok,
  COUNT(*) FILTER (WHERE name = 'tickets_continue') AS ingressos_ok,
  COUNT(*) FILTER (WHERE name = 'checkout_submit') AS checkout_envios,
  COUNT(*) FILTER (WHERE name = 'reservation_created') AS reservas
FROM cinema_growth_events
WHERE created_at >= NOW() - INTERVAL '14 days'
GROUP BY 1 ORDER BY 1 DESC;

-- reconciliação (últimos 7 dias)
SELECT
  (SELECT COUNT(*) FROM cinema_growth_events WHERE name = 'reservation_created' AND created_at >= NOW() - INTERVAL '7 days') AS eventos,
  (SELECT COUNT(*) FROM cinema_orders WHERE created_at >= NOW() - INTERVAL '7 days') AS pedidos;
```

## 11. Matriz de teste

| Caso | Esperado |
|---|---|
| Evento válido | 204; linha com `path` normalizado |
| `name` desconhecido | 400; nada gravado |
| `props` com chave extra | 204; chave descartada |
| `props` com tipo errado | 204; prop descartada |
| Corpo >1 KB | 413 |
| 61 eventos na janela | 429 no 61º |
| `path=/reserva/<uuid>` | gravado `/reserva/:id`; UUID ausente |
| Evento com `props.order_id` | chave descartada |
| `DNT=1` no navegador | nenhum request |
| Fluxo E2E de compra | `checkout_submit` + `reservation_created` presentes |
| Varredura de PII no banco | 0 linhas com UUID, `@` ou sequência de 10+ dígitos em `path`/`props` |
| Retenção | linha de 91 dias apagada após a próxima inserção |

## 12. Privacidade

- Atualizar `/privacidade` com: "Registramos eventos anônimos e agregados de uso (etapa do funil, sessão pública, quantidade de assentos e valor total) para entender e melhorar o site. Não usamos cookies de rastreamento e não guardamos IP nem qualquer dado que identifique você; esses registros são apagados após 90 dias."
- Segurança revisa a tabela, o endpoint e a ausência de PII antes do deploy.
- O painel nunca mostra uma linha individual, só agregados (mínimo 5 por célula).

## 13. Aceite final (G-01)

- [ ] Endpoint, tabela, rate limit e retenção implementados e testados.
- [ ] Cliente dispara os 10 eventos mapeados, com DNT respeitado.
- [ ] Painel mostra as 6 etapas e a reconciliação.
- [ ] Varredura de PII: 0 resultados.
- [ ] `/privacidade` atualizada.
- [ ] 7 dias de baseline registrados antes de qualquer experimento E-01..E-03.
