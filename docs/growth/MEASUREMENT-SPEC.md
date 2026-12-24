# Spec de medição do funil - Meqe Cine

- **Autor:** Growth/SEO
- **Status:** proposta para CEO; implementação de Dados (métricas), Backend (API/tabela) e Frontend (cliente/painel)
- **Achado:** G-01 em `company/growth/AUDIT.md`
- **Objetivo:** tornar conversão, abandono e retenção observáveis sem coletar PII e sem cookies de rastreamento.

## 1. Decisão necessária

Construir a medição first-party (recomendada, alinhada à política de privacidade atual) **ou** contratar Vercel Analytics (cookieless; exige atualizar a política). Até a decisão, nada é implementado.

## 2. Contrato do evento

`POST /api/eventos` (público, rate limit igual ao de reservas):

```json
{
  "name": "screening_click",
  "path": "/",
  "props": { "screening_id": "04-02-2027-22h11", "available_seats": 8 }
}
```

Regras:

- `name` apenas da allowlist abaixo; desconhecido → 400.
- `props` só com as chaves permitidas por evento; valores string/número/boolean; máximo 1 KB; chaves desconhecidas são descartadas.
- Nunca aceitar nome, telefone, e-mail, IP, user agent completo ou texto livre.
- O IP só pode ser usado com o hash HMAC já existente para rate limit; não é armazenado no evento.
- Resposta sempre 204 (sem revelar validação a bots); erros de validação em log interno.

## 3. Tabela e retenção (Backend/Dados)

```sql
CREATE TABLE IF NOT EXISTS cinema_growth_events (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS cinema_growth_events_created_idx
  ON cinema_growth_events (created_at);
CREATE INDEX IF NOT EXISTS cinema_growth_events_name_created_idx
  ON cinema_growth_events (name, created_at);
```

- Retenção: apagar registros com mais de 90 dias na própria inserção (mesmo padrão dos rate limits).
- Sem FK para pedidos: o evento é anônimo. A reconciliação é por contagem agregada, não por pessoa.

## 4. Allowlist

| Evento | Props permitidas |
|---|---|
| `page_view` | `referrer_group` (direct, social, organic, internal) |
| `screening_click` | `screening_id`, `available_seats` |
| `seat_select` | `screening_id`, `seat_count` |
| `seats_continue` | `screening_id`, `seat_count` |
| `tickets_continue` | `screening_id`, `seat_count`, `half_count`, `total_cents` |
| `checkout_submit` | `screening_id`, `seat_count`, `total_cents` |
| `reservation_created` | `screening_id`, `total_cents` |
| `reservation_error` | `screening_id`, `error_code` |
| `reservation_view` | `status` |
| `pwa_install` | - |

- `referrer_group` é calculado no cliente a partir de `document.referrer` (domínio de busca → organic; redes → social; vazio → direct; mesmo host → internal). Nenhum referrer completo é enviado.
- `screening_id` é público (aparece na URL) e não identifica pessoa.

## 5. Cliente (Frontend)

`lib/shared/track.ts`:

```ts
export function track(name: string, props: Record<string, string | number | boolean> = {}) {
  const body = JSON.stringify({ name, path: location.pathname, props });
  if (navigator.sendBeacon?.('/api/eventos', body)) return;
  void fetch('/api/eventos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true });
}
```

- Chamar nos pontos: home (`screening_click`), `SeatPicker` (`seat_select`, `seats_continue`), `TicketChooser` (`tickets_continue`), `CheckoutForm` (`checkout_submit`, `reservation_created`, `reservation_error`), `OrderStatus` (`reservation_view`).
- Nunca bloquear a navegação: falha de evento é silenciosa.
- Respeitar `navigator.doNotTrack === '1'` (não enviar).

## 6. Painel (Dados + Frontend)

Aba "Funil" no admin, períodos hoje/semana/tudo:

- Contagem e taxa por etapa: home → sessão → assentos → ingressos → checkout → reserva criada.
- Reservas criadas vs `cinema_orders` (reconciliação; alerta se diferença >5%).
- Expirados/cancelados/pagos por dia (já existem no banco).
- Sessões mais visitadas (screening_id) sem cruzar com dados pessoais.
- Sem gráfico de pessoa; apenas agregados com mínimo de 5 eventos por célula (proteção contra reidentificação).

## 7. Aceite

- [ ] Teste unitário do validador: nome desconhecido, prop extra, payload grande, PII conhecida → rejeitados.
- [ ] E2E de compra completa gera `checkout_submit` e `reservation_created`.
- [ ] Nenhuma coluna ou prop contém PII (revisão de Segurança).
- [ ] `cinema_orders` e `reservation_created` batem com diferença ≤5%.
- [ ] Retenção de 90 dias comprovada por teste.
- [ ] `/privacidade` atualizado descrevendo o evento anônimo e a retenção.
- [ ] Painel mostra as 6 etapas nos 3 períodos.
