# Dados e Métricas - Meqe Cine

Dono: Head de Dados/Analytics (`dados`) - área `company/data/` e `docs/data/`.
Atualizado: 2026-12-24 16:54 (America/Sao_Paulo)
Status: auditoria inicial da camada de dados; §11 (reconciliação canônica P0-3) publicada e reconciliada em 2026-12-24 - Backend entregou, divergência API(SQL) x canônica = 0; restam os cards do Frontend (spec §3B). A instalação de produção começa vazia (`database/migrations/0002_initial_screenings.sql`); não há baseline histórico ainda. As consultas foram validadas no banco local de desenvolvimento/QA (dados sintéticos - seção 7.3).

## 1. Entidades e grão

| Entidade | Grão | Chave | Papel analítico |
|---|---|---|---|
| `cinema_screenings` | sessão | `id` (`DD-MM-AAAA-HHhMM`, horário de SP) | dimensão de sessão/filme/capacidade |
| `cinema_orders` | pedido | `id` UUID | fato de pré-reserva/pagamento; `total_cents` é o valor cobrado |
| `cinema_order_items` | assento por pedido | (`order_id`, `seat_code`) | fato de ingresso: tipo (inteira/meia) e preço |
| `cinema_seats` | assento por sessão | (`screening_id`, `seat_code`) | estoque: `available`/`held`/`sold`, tipo e preço |
| `cinema_users` | conta | `id` UUID | cliente ou equipe; `created_at` |
| `cinema_user_sessions` | login | `nonce` | atividade de conta (sessão de 8h) |
| `cinema_admin_sessions` | login do painel | `nonce` | sessão administrativa (1h) |
| `cinema_account_audit` | ação da equipe | `id` bigserial | auditoria de contas (não cobre bilheteria) |
| `cinema_reservation_rate_limits` / `cinema_admin_login_rate_limits` | janela de abuso | (`ip_hash`, `window_start`) | operacional/segurança, não KPI de negócio |

Estados de pedido (`cinema_orders.status`): `held` → `paid` | `expired` | `cancelled`. Não existe `refunded` nem cancelamento de pedido pago.

## 2. Convenções canônicas

- **Moeda**: inteiro em centavos (`*_cents`/`*_centavos`). Inteira R$ 40,00 (4000); meia R$ 20,00 (2000).
- **Fuso**: America/Sao_Paulo (-03:00). Dia = 00:00-24:00 SP; semana = segunda a domingo (ISO, `date_trunc('week')`).
- **Receita** sem qualificador = **regime de caixa**: `SUM(total_cents)` de pedidos `paid` pela data `paid_at`. **Receita de sessão** = a mesma soma agrupada por `screening_id` (data em que o filme passa). As duas não são intercambiáveis.
- **Pedido ≠ ingresso**: 1 pedido tem de 1 a 10 assentos (`cinema_order_items`). Todo número rotulado "ingressos" deve vir dos itens, nunca de `COUNT(orders)`.
- **Pré-reserva ativa** = `status='held' AND expires_at > NOW()`. Nunca confiar só no status: a expiração é preguiçosa (R6).
- Vendas online fecham 15 min antes do início da sessão (`HOLD_MINUTES` em `lib/server/booking.ts`).

## 3. Definições canônicas de métricas

| Métrica (id) | Fórmula | Fonte | Grão | Existe hoje? |
|---|---|---|---|---|
| `receita_realizada_centavos` | `SUM(total_cents) WHERE status='paid' AND paid_at IN janela` | `cinema_orders` | pedido → dia/semana/período | Sim (`getAdminSummary`, `getDailyReport`, `getReportSeries`) |
| `pedidos_pagos` | `COUNT(*)` com o mesmo filtro | `cinema_orders` | pedido | Sim |
| `ingressos_pagos` | `COUNT(items)` de pedidos `paid` | `cinema_order_items` | ingresso | Não (só assento vendido por sessão) |
| `meias_pagas` / `mix_meia` | `COUNT(*) FILTER (ticket_type='half')` / `COUNT(*)` | itens de pedidos pagos | ingresso | Não (só cota por sessão) |
| `ticket_medio_pedido_centavos` | `receita_realizada / pedidos_pagos` | derivada | pedido | Parcial (KPIs brutos na tela) |
| `preco_medio_ingresso_centavos` | `receita_realizada / ingressos_pagos` | derivada | ingresso | Não |
| `assentos_por_pedido` | `ingressos_pagos / pedidos_pagos` | derivada | pedido | Não |
| `ocupacao_sessao` | `COUNT(seats sold) / screening.seat_capacity` | `cinema_seats` + `cinema_screenings` | sessão | Parcial (painel mostra por sessão futura) |
| `ocupacao_agregada` | `SUM(vendidos) / SUM(capacidade)` das sessões da janela | idem | sessão agregada | Não |
| `assentos_vendidos` | `COUNT(seats state='sold')` | `cinema_seats` | assento | Sim por sessão |
| `pre_reservas_ativas` | `COUNT(orders held AND expires_at > NOW())` | `cinema_orders` | pedido | Sim (`waitingOrders`) |
| `sessoes_vendas_abertas` | `COUNT(screenings sales_enabled AND starts_at > NOW())` | `cinema_screenings` | sessão | Sim (`sessionsOpen`) |
| `convertidos` / `expirados` / `cancelados` | por coorte de `created_at`: `paid`; `expired` ou `held` vencido; `cancelled` | `cinema_orders` | pedido | Não consolidado |
| `taxa_conversao_pre_reserva` | `convertidos / (convertidos + expirados + cancelados)` da coorte madura (≥ 1 dia) | `cinema_orders` | coorte | Não |
| `taxa_expiracao` | `expirados / criados` | `cinema_orders` | coorte | Não |
| `retiradas` | `COUNT(orders checked_in_at IN janela)` | `cinema_orders` | pedido | Sim (`checkedInTickets`, mas rotulado ingressos - R2) |
| `taxa_retirada` | `retirados / pagos` de sessões já iniciadas | `cinema_orders` | pedido | Não |
| `no_show` | pagos com sessão iniciada há > 2h e `checked_in_at IS NULL` | `cinema_orders` | pedido | Não |
| `tempo_ate_pagamento` | `paid_at - created_at` (mediana) | `cinema_orders` | pedido | Não |
| `recompra_conta_60d` | contas com ≥ 2 pedidos pagos em 60d / contas com ≥ 1 | `cinema_orders.user_id` | conta | Não |
| `novas_contas` | `COUNT(cinema_users WHERE created_at IN janela)` | `cinema_users` | conta | Não |
| `receita_por_sessao` | `SUM(total_cents) GROUP BY screening_id` | `cinema_orders` | sessão | Parcial (só sessões futuras no painel) |

## 4. Métrica-norte

**Ingressos pagos por semana (SP).** Contagem de assentos em pedidos `paid`, pela data de pagamento.

Justificativa: o preço é fixo em duas faixas (R$ 40/R$ 20), então a receita oscila pelo mix de meia; ingresso pago mede demanda real e é a base de receita, ocupação e retenção. Alternativa considerada e rejeitada por ora: receita realizada como norte - o mix de meia distorce a comparação entre semanas, não há pagamento online e a bilheteria confirma manualmente.

Guardrails: receita realizada; ocupação agregada; mix de meia dentro da cota por sessão (40% da capacidade); taxa de expiração; no-show; zero divergência de reconciliação (seção 7).

Meta inicial: **não existe baseline** (instalação vazia). Definir baseline após as primeiras 4 semanas de operação - não inventar meta.

## 5. KPIs por público

- **Operação diária**: sessões abertas, pré-reservas ativas, pedidos pagos, ingressos pagos, receita, retiradas, no-show, meias a conferir na portaria.
- **Produto semanal**: conversão pré-reserva → pago, assentos por pedido, mix de meia, ocupação média, tempo até pagamento, taxa de expiração.
- **Negócio mensal**: receita, ticket médio, ocupação agregada, recompra 60d, novas contas, retenção por coorte.

## 6. Riscos de integridade e viés (com evidência no código)

- **R1 - O CSV de pedidos não é livro-caixa.** `getAdminOrders` (`lib/server/booking.ts`) filtra `orders.status IN ('held','paid')` e `screening.starts_at > NOW() - INTERVAL '24 hours'`; `app/api/admin/pedidos/route.ts` exporta exatamente isso, paginado. Pedidos pagos de sessões com mais de 24h desaparecem do CSV, e expirados/cancelados nunca entram - enquanto `/api/admin/resumo?periodo=all` conta todos os pagos. Reconciliação CSV × KPI não fecha por desenho.
- **R2 - "Ingressos retirados" conta pedidos.** `getReportSeries`/`getDailyReport` fazem `COUNT(*) FROM cinema_orders WHERE checked_in_at ...`, e o CSV de `app/api/admin/relatorio/route.ts` rotula a coluna como `ingressos_retirados`. Um pedido tem até 10 assentos: o número subestima ingressos e impede no-show por ingresso.
- **R3 - O resumo mistura dois relógios.** Em `getAdminSummary`, `sessionsOpen` e `waitingOrders` filtram `screening.starts_at`; `paidOrders` e `revenueCents` filtram `paid_at`. "Hoje" significa coisas diferentes em KPIs vizinhos.
- **R4 - `waitingOrders` no período "tudo" não exige sessão futura.** A subconsulta só filtra status/`expires_at`; pré-reserva ativa de sessão já iniciada conta como "aguardando pagamento".
- **R5 - `half_confirmed_at` não prova conferência de meia.** `createReservation` grava `half_confirmed_at = NOW()` no ato da pré-reserva, e `settleOrder` (mark-paid) valida `verifiedHalfSeats` em memória sem persistir a conferência. Métrica de "meia confirmada" por essa coluna é inválida; a evidência documental não fica auditável.
- **R6 - Expiração é preguiçosa.** `expireReservations` roda só em `getUpcomingScreenings`, `getManagedScreenings`, `getPublicOrder`, `createReservation`, `cancelUserOrder`, `settleOrder`, `getAdminOrders` e `getUserOrders` - não em `getAdminSummary`, `getDailyReport` nem `getReportSeries`. `status='held'` pode estar vencido; sempre normalizar com `expires_at`.
- **R7 - Retenção perde o vínculo na exclusão de conta.** `deleteOwnAccount` (`lib/server/accounts.ts`) faz `user_id = NULL` e anonimiza o comprador; a migration 0006 usa `ON DELETE SET NULL`. Correto por LGPD, mas recompra/retenção histórica subcontam contas excluídas. É limitação documentada, não bug.
- **R8 - Não existe cancelamento/estorno de pedido pago.** `releaseHeldOrder` só aceita `held`; não há status `refunded`. A receita é bruta para sempre e devoluções operacionais não são representáveis.
- **R9 - Total do pedido e itens são independentes.** `cinema_orders.total_cents`, `cinema_order_items.price_cents` e `cinema_seats.price_cents` não têm CHECK/trigger de igualdade entre si. Um bug de escrita pode divergir sem o banco reclamar.
- **R10 - Capacidade é denormalizada.** `cinema_screenings.seat_capacity` × contagem real em `cinema_seats`: `createScreening`/`updateScreeningSeats` sincronizam, mas não há constraint. Ocupação usa a capacidade declarada como denominador.
- **R11 - Sem índice de análise em `paid_at`/`checked_in_at`.** `cinema_orders` tem índices de sessão/status/expiração e `user_id`; relatórios por data varrem a tabela. Irrelevante hoje, risco de latência em escala.
- **R12 - Identidade de cliente é fraca.** `buyer_email` é opcional e não há chave natural de cliente; telefone é texto de 13 dígitos. Deduplicação e retenção de convidado não são confiáveis sem conta.
- **R13 - Ação de bilheteria não tem autor.** Pagamento, check-in e cancelamento gravam só timestamp; `cinema_account_audit` cobre contas, não caixa. Não há como investigar divergência de caixa por operador.
- **R14 - A programação esconde o passado.** `getManagedScreenings` filtra `starts_at > NOW()`: receita/ocupação de sessões passadas não aparecem no painel, só no CSV limitado (R1).

## 7. Consultas propostas e validação

### 7.1 Reconciliação de integridade

```sql
-- 1) total do pedido difere da soma dos itens
SELECT o.id, o.total_cents, COALESCE(i.items_sum, 0) AS items_sum
FROM cinema_orders o
LEFT JOIN (SELECT order_id, SUM(price_cents) AS items_sum
           FROM cinema_order_items GROUP BY order_id) i ON i.order_id = o.id
WHERE o.status = 'paid' AND o.total_cents <> COALESCE(i.items_sum, 0);

-- 2) pedido pago sem assento vendido
SELECT o.id, o.total_cents
FROM cinema_orders o
LEFT JOIN cinema_seats s ON s.reservation_order_id = o.id AND s.state = 'sold'
WHERE o.status = 'paid'
GROUP BY o.id
HAVING COUNT(s.seat_code) = 0;

-- 3) assento vendido vinculado a pedido não pago
SELECT DISTINCT o.id, o.status
FROM cinema_seats s JOIN cinema_orders o ON o.id = s.reservation_order_id
WHERE s.state = 'sold' AND o.status <> 'paid';

-- 4) consistência temporal
SELECT id FROM cinema_orders WHERE status = 'paid' AND paid_at IS NULL;
SELECT id FROM cinema_orders WHERE paid_at < created_at;
SELECT COUNT(*) AS held_vencido FROM cinema_orders WHERE status = 'held' AND expires_at <= NOW();
SELECT COUNT(*) AS assento_held_vencido FROM cinema_seats WHERE state = 'held' AND hold_expires_at <= NOW();

-- 5) capacidade declarada x mapa real
SELECT sc.id, sc.seat_capacity, COUNT(s.seat_code) AS assentos
FROM cinema_screenings sc LEFT JOIN cinema_seats s ON s.screening_id = sc.id
GROUP BY sc.id
HAVING sc.seat_capacity <> COUNT(s.seat_code);

-- 6) meia acima da cota (40% da capacidade)
SELECT sc.id, sc.seat_capacity, FLOOR(sc.seat_capacity * 0.4) AS cota,
  COUNT(*) FILTER (WHERE s.state IN ('held','sold') AND s.ticket_type = 'half') AS meias_usadas
FROM cinema_screenings sc JOIN cinema_seats s ON s.screening_id = sc.id
GROUP BY sc.id
HAVING COUNT(*) FILTER (WHERE s.state IN ('held','sold') AND s.ticket_type = 'half') > FLOOR(sc.seat_capacity * 0.4);
```

### 7.2 Séries e funil canônicos (proposta de relatório)

```sql
-- Série diária por INGRESSO (substitui a série atual por pedido)
SELECT to_char(d.dia AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS dia,
  COUNT(DISTINCT o.id) AS pedidos,
  COUNT(i.seat_code) AS ingressos,
  COUNT(*) FILTER (WHERE i.ticket_type = 'half') AS meias,
  COALESCE(SUM(i.price_cents), 0) AS receita_centavos
FROM generate_series($1::timestamptz, $1::timestamptz + make_interval(days => $2::int) - INTERVAL '1 day', INTERVAL '1 day') AS d(dia)
LEFT JOIN cinema_orders o
  ON o.status = 'paid' AND o.paid_at >= d.dia AND o.paid_at < d.dia + INTERVAL '1 day'
LEFT JOIN cinema_order_items i ON i.order_id = o.id
GROUP BY d.dia ORDER BY d.dia;

-- Funil por coorte de pré-reserva (desfecho normalizado)
WITH coorte AS (
  SELECT id,
    CASE WHEN status = 'paid' THEN 'pago'
         WHEN status = 'cancelled' THEN 'cancelado'
         WHEN status = 'held' AND expires_at > NOW() THEN 'ativo'
         ELSE 'expirado' END AS desfecho
  FROM cinema_orders
  WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz
)
SELECT desfecho, COUNT(*) FROM coorte GROUP BY desfecho ORDER BY desfecho;

-- Ocupação e no-show de sessões passadas
SELECT sc.id, sc.starts_at, sc.seat_capacity,
  COUNT(*) FILTER (WHERE s.state = 'sold') AS vendidos,
  ROUND(100.0 * COUNT(*) FILTER (WHERE s.state = 'sold') / NULLIF(sc.seat_capacity, 0), 1) AS ocupacao_pct
FROM cinema_screenings sc LEFT JOIN cinema_seats s ON s.screening_id = sc.id
WHERE sc.starts_at < NOW()
GROUP BY sc.id ORDER BY sc.starts_at DESC;

SELECT COUNT(*) FILTER (WHERE o.checked_in_at IS NULL) AS nao_retirados,
       COUNT(*) AS pagos
FROM cinema_orders o JOIN cinema_screenings sc ON sc.id = o.screening_id
WHERE o.status = 'paid' AND sc.starts_at < NOW() - INTERVAL '2 hours';

-- Recompra (somente contas)
SELECT user_id, COUNT(*) AS pedidos_pagos,
  COUNT(DISTINCT date_trunc('month', paid_at AT TIME ZONE 'America/Sao_Paulo')) AS meses_com_compra,
  MIN(paid_at) AS primeiro, MAX(paid_at) AS ultimo
FROM cinema_orders
WHERE status = 'paid' AND user_id IS NOT NULL
GROUP BY user_id;
```

### 7.3 Validação no banco local (dados sintéticos, 2026-12-23)

Execução somente leitura via PGlite sobre `.local-db`: 395 sessões, 1.989 pedidos (431 pagos, 1.079 cancelados, 479 expirados), 2.746 itens, 3.532 assentos, 205 contas.

- Integridade: **zero violações** nas checagens 1-6 (total × itens, pago × assento vendido, vendido × pago, datas, capacidade, cota de meia, held vencido).
- R2 quantificado: 431 pedidos pagos = **861 ingressos** (2,00 por pedido); 375 pedidos retirados = **750 ingressos**. O relatório atual mostraria 375 no lugar de 750.
- R1 quantificado: a janela de 24h esconderia **3 de 431** pedidos pagos e **R$ 180,00 de R$ 27.160,00** (2.698.000 × 2.716.000 centavos).
- Mix de meia: 364 de 861 ingressos pagos (42,3%). A cota é por sessão, não global - não é violação por si só.
- Recompra: apenas 1 pedido pago vinculado a conta; 0 contas recorrentes. Amostra sem valor de negócio.
- Ressalva: o banco local contém dados de demonstração/e2e, não verdade de negócio. Serve para provar que as consultas rodam, não para conclusões de mercado.

## 8. Lacunas de instrumentação

- **G1** Sem série de KPIs por ingresso (o painel só conta pedidos).
- **G2** Sem eventos de funil além do pedido (visita, seleção de assento, início de checkout) - não dá para medir abandono antes da pré-reserva.
- **G3** Sem `cancelled_at`/`expired_at`: não há quando o pedido morreu, só `expires_at`.
- **G4** Sem modelo de estorno/devolução (R8).
- **G5** Check-in por pedido, não por assento: retirada parcial não é representável.
- **G6** Sem autor da ação de bilheteria (R13).
- **G7** Sem persistência da conferência documental de meia (R5).
- **G8** Cliente convidado sem identidade; e-mail opcional e sem consentimento de marketing.
- **G9** Sem snapshot histórico/warehouse. Mitigante: sessões com pedidos não podem ser excluídas e o mapa não muda com pedidos, então o passado é reconstruível das tabelas vivas.
- **G10** Nenhuma checagem de qualidade de dados no `npm run verify`.
- **G11** Sem exportação/relatório de ocupação por sessão (só a tela).
- **G12** Sem definição de retenção de conta: `cinema_user_sessions` expira em 8h e não há `last_seen_at`.

## 9. Ritual de dados

1. Toda métrica nova é definida aqui **antes** de entrar em dashboard, relatório ou CSV.
2. Antes de publicar número: rodar a reconciliação da seção 7.1. Divergência > 0 é incidente, não arredondamento.
3. Cada ciclo registra em `company/reports/dados.md`; propostas de código vão ao CEO (`company/inbox/ceo/<slug>.md`), nunca direto na área de outro cargo.
4. Próxima revisão obrigatória: quando houver o primeiro dado real de bilheteria - definir baseline da métrica-norte e revisar as definições com números reais.

## 10. Alinhamento com Produto (2026-12-23)

- **Convergência**: `company/product/METRICS.md` (CPO) define a mesma métrica-norte - "ingressos pagos por semana", mesma fórmula e mesmo fuso. Sem conflito.
- **Divergência a resolver - conversão de pré-reserva**: Produto usa `pagos / criados` da coorte semanal, mantendo ativos no denominador e ajustando uma semana depois; aqui uso `pagos / (pagos + expirados + cancelados)` de coorte madura (≥ 1 dia). A madura é comparável entre semanas sem ajuste retroativo; a corrente mostra fricção na hora. Decisão proposta: publicar as duas com nomes distintos - `conversao_corrente` e `conversao_madura` - em vez de escolher uma.
- **Divergência a resolver - ocupação**: Produto diz "assentos pagos / capacidade das sessões já realizadas, ponderado por sessão"; aqui uso `SUM(assentos vendidos) / SUM(capacidade)` (ponderada por capacidade). A ponderada por capacidade responde "quanto da sala encheu"; a média por sessão responde "quão cheia é a sessão típica". Publicar as duas com sufixos `_capacidade` e `_sessao_media`.
- **Lacuna comum**: Produto pede excluir pedidos de teste/E2E, mas `cinema_orders` não tem marcador de origem/teste e o e2e compartilha o banco local com o desenvolvimento. Sem marcador, qualquer número local é contaminado. Proposta: coluna `source`/`is_test` no pedido (Backend), preenchida por ambiente. **Decisão CEO (BOARD 2026-12-24 19:55Z): item P1 próprio** - especificação de Dados em `company/data/P1-SOURCE-IS-TEST.md`; detalhamento com o Produto no próximo ciclo.
- **Dependência**: guardrails de Produto (409 por 100 reservas, 5xx, p95) só existem quando houver instrumentação de eventos - cobertos pelas lacunas G2/G10 deste documento.

## 11. Reconciliação canônica P0-3 - pedidos x ingressos (2026-12-24)

Dono: Dados/Analytics. Fonte normativa: spec `company/product/specs/P0-3-pedidos-x-ingressos.md` §2 (definição canônica) e CA-1..CA-8. Estado em 2026-12-24: **Backend entregou** (relatório `company/reports/backend.md`, 16:54) - `getReportSeries`/`getDailyReport` expõem `paidOrders`, `paidTickets`, `checkedInOrders`, `checkedInTickets` (ingressos sempre de `cinema_order_items`); CSV de `/api/admin/relatorio` com as 6 colunas canônicas via `reportSeriesToCsv` (`lib/shared/csv.ts`); `/api/admin/resumo` mantém `paidOrders` e ganha `paidTickets`. Reconciliação executada em §11.7: divergência zero na camada API/SQL; pendente só a UI do Frontend (spec §3B, fora da área de Dados).

### 11.1 Definições (6 colunas canônicas)

| Coluna | Definição | Relógio da janela |
|---|---|---|
| `data` | dia SP (`AAAA-MM-DD`) | série de dias SP (generate_series) |
| `receita_centavos` | `SUM(orders.total_cents)` de pedidos `paid` | `paid_at` na janela |
| `pedidos_pagos` | `COUNT(orders)` `status='paid'` | `paid_at` na janela |
| `ingressos_pagos` | `COUNT(cinema_order_items)` dos pedidos pagos | `paid_at` do pedido na janela |
| `pedidos_retirados` | `COUNT(orders)` com `checked_in_at` na janela (spec §2, sem filtro de status) | `checked_in_at` na janela |
| `ingressos_retirados` | `COUNT(itens)` dos pedidos retirados | `checked_in_at` do pedido na janela |

Regra de ouro (spec §2): todo número rotulado "ingressos" vem de `cinema_order_items`, nunca de `COUNT(orders)`. Receita vem de `orders.total_cents` (não somar itens, para não multiplicar por fan-out do JOIN); a igualdade `total_cents = SUM(items.price_cents)` é checada na Q-CANON-4.

### 11.2 Janela (America/Sao_Paulo)

- Série/CSV: `$1` = início do dia SP como timestamptz (`'AAAA-MM-DDT00:00:00-03:00'`, exatamente o `start` de `reportWindow` em `booking.ts`) e `$2` = nº de dias (1..31). Dia = `[dia, dia + 1 day)`.
- Resumo (`today`/`week`/`all`): início = `date_trunc('day'|'week', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'`; `all` = sem limite inferior. Mesma semântica de `getAdminSummary`.

### 11.3 Q-CANON-1 - série diária (fonte da verdade do CSV e do painel)

```sql
-- $1: início da janela (meia-noite SP, ex.: '2026-12-24T00:00:00-03:00'); $2: dias (1..31)
SELECT to_char(d.dia AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS data,
  (SELECT COUNT(*) FROM cinema_orders o
    WHERE o.status = 'paid' AND o.paid_at >= d.dia AND o.paid_at < d.dia + INTERVAL '1 day') AS pedidos_pagos,
  (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id = o.id
    WHERE o.status = 'paid' AND o.paid_at >= d.dia AND o.paid_at < d.dia + INTERVAL '1 day') AS ingressos_pagos,
  (SELECT COUNT(*) FROM cinema_orders o
    WHERE o.checked_in_at >= d.dia AND o.checked_in_at < d.dia + INTERVAL '1 day') AS pedidos_retirados,
  (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id = o.id
    WHERE o.checked_in_at >= d.dia AND o.checked_in_at < d.dia + INTERVAL '1 day') AS ingressos_retirados,
  (SELECT COALESCE(SUM(o.total_cents), 0) FROM cinema_orders o
    WHERE o.status = 'paid' AND o.paid_at >= d.dia AND o.paid_at < d.dia + INTERVAL '1 day') AS receita_centavos
FROM generate_series($1::timestamptz,
                     $1::timestamptz + make_interval(days => $2::int) - INTERVAL '1 day',
                     INTERVAL '1 day') AS d(dia)
ORDER BY d.dia;
```

### 11.4 Q-CANON-2 - agregado da janela inteira (conferência de totais)

```sql
SELECT
  (SELECT COUNT(*) FROM cinema_orders o
    WHERE o.status='paid' AND o.paid_at >= $1::timestamptz
      AND o.paid_at < $1::timestamptz + make_interval(days => $2::int)) AS pedidos_pagos,
  (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id = o.id
    WHERE o.status='paid' AND o.paid_at >= $1::timestamptz
      AND o.paid_at < $1::timestamptz + make_interval(days => $2::int)) AS ingressos_pagos,
  (SELECT COUNT(*) FROM cinema_orders o
    WHERE o.checked_in_at >= $1::timestamptz
      AND o.checked_in_at < $1::timestamptz + make_interval(days => $2::int)) AS pedidos_retirados,
  (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id = o.id
    WHERE o.checked_in_at >= $1::timestamptz
      AND o.checked_in_at < $1::timestamptz + make_interval(days => $2::int)) AS ingressos_retirados,
  (SELECT COALESCE(SUM(total_cents),0) FROM cinema_orders o
    WHERE o.status='paid' AND o.paid_at >= $1::timestamptz
      AND o.paid_at < $1::timestamptz + make_interval(days => $2::int)) AS receita_centavos;
-- Variante "tudo" (resumo all): remover os limites de janela das 5 subconsultas.
```

### 11.5 Q-CANON-3 - resumo do painel (today/week/all) com paidTickets e retirados (B3)

```sql
WITH period AS (
  SELECT CASE $1 WHEN 'today' THEN date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'
                 WHEN 'week'  THEN date_trunc('week', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'
                 ELSE NULL END AS start)
SELECT
  (SELECT COUNT(*) FROM cinema_orders, period
    WHERE status='paid' AND (period.start IS NULL OR paid_at >= period.start)) AS pedidos_pagos,
  (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id=o.id, period
    WHERE o.status='paid' AND (period.start IS NULL OR o.paid_at >= period.start)) AS ingressos_pagos,
  (SELECT COUNT(*) FROM cinema_orders, period
    WHERE checked_in_at IS NOT NULL AND (period.start IS NULL OR checked_in_at >= period.start)) AS pedidos_retirados,
  (SELECT COUNT(*) FROM cinema_orders o JOIN cinema_order_items i ON i.order_id=o.id, period
    WHERE o.checked_in_at IS NOT NULL AND (period.start IS NULL OR o.checked_in_at >= period.start)) AS ingressos_retirados,
  (SELECT COALESCE(SUM(total_cents),0) FROM cinema_orders, period
    WHERE status='paid' AND (period.start IS NULL OR paid_at >= period.start)) AS receita_centavos;
```

### 11.6 Q-CANON-4 - integridade específica do P0-3 (tudo zero)

```sql
SELECT
  (SELECT COUNT(*) FROM cinema_orders o WHERE o.status='paid'
     AND NOT EXISTS (SELECT 1 FROM cinema_order_items i WHERE i.order_id=o.id)) AS pagos_sem_itens,
  (SELECT COUNT(*) FROM cinema_orders o
     JOIN (SELECT order_id, SUM(price_cents) AS s FROM cinema_order_items GROUP BY order_id) x
       ON x.order_id=o.id
     WHERE o.status='paid' AND o.total_cents <> x.s) AS pagos_total_diverge_itens,
  (SELECT COUNT(*) FROM cinema_orders
     WHERE checked_in_at IS NOT NULL AND status <> 'paid') AS retirados_nao_pagos;
```

`retirados_nao_pagos > 0` invalida a leitura de `pedidos_retirados` sem status (spec §2) e é incidente: ou o check-in vazou para pedido não pago, ou a definição precisa de filtro `status='paid'` aprovado por CEO/Produto antes de publicar.

### 11.7 Protocolo de reconciliação painel/CSV x SQL (meta: divergência zero)

1. Rodar Q-CANON-1 para a mesma janela do CSV (`dia`/`dias` de `/api/admin/relatorio`) e Q-CANON-3 para o período do painel (`today`/`week`/`all`).
2. Comparar célula a célula: 6 colunas x N dias (CSV) e `paidOrders`/`paidTickets`/`revenueCents` (resumo). Divergência = `valor_api - valor_sql` por célula; qualquer != 0 = incidente (§9), nunca arredondamento.
3. Rodar Q-CANON-4 e §7.1: qualquer não-zero bloqueia a publicação do número.
4. Registrar na revisão semanal: janela, valores SQL, valores API, divergência por coluna (template em `WEEKLY-REVIEW.md`).
5. Cobertura mínima (CA-8): pedido de 1 assento => 1 pedido = 1 ingresso nas duas contagens.

**Divergência pré-entrega (histórica, até 2026-12-24 16:54):** `ingressos_retirados` do relatório = 375 (pedidos) vs 750 canônico (SQL) => -375 (-50,0%), mais ausência de `ingressos_pagos`/`pedidos_retirados` no CSV e de `paidTickets` no resumo. **Pós-entrega (2026-12-24, cópia somente-leitura do `.local-db` via PGlite): divergência = 0** - SQL do Backend (`getReportSeries`) x Q-CANON-1 célula a célula em 13 dias (2026-12-12 +13d) x 6 colunas (totais 431/861 pagos, 375/750 retirados, 2.716.000 centavos) e resumo x Q-CANON-3 em `all` (431/861), `week` (256/512, R$ 16.540,00) e `today` (0/0); CSV conferido por código: header canônico e ordem `data,receita,paidOrders,paidTickets,checkedInOrders,checkedInTickets` = header. Limite: painel autenticado via HTTP não foi exercitado (exige sessão admin/servidor); a UI final depende dos cards do Frontend (§3B) - reconciliar a tela quando ela entregar.

### 11.8 Validação executada (somente leitura, cópia local do `.local-db` via PGlite, 2026-12-24 ~16:53 SP)

- Q-CANON-1 com `$1='2026-12-12T00:00:00-03:00'`, `$2=13`: 13 dias; somas = 431 pedidos pagos, 861 ingressos pagos, 375 pedidos retirados, 750 ingressos retirados, receita 2.716.000 centavos (R$ 27.160,00) - idênticas ao agregado direto (Q-CANON-2 sem janela) e ao §7.3.
- Dias com movimento: 12/12 (92/184 pagos, 37/74 retirados), 13/12 (6/11, 5/10), 19/12 (21/42, 21/42), 20/12 (56/112, 56/112), 21/12 (152/304, 152/304), 22/12 (104/208, 104/208). Todo pedido pago tem exatamente 2,00 ingressos em média nesse dataset sintético - não usar como baseline de negócio (§7.3).
- Q-CANON-4: `pagos_sem_itens=0`, `pagos_total_diverge_itens=0`, `retirados_nao_pagos=0`.
- Q-CANON-3 (`today` em 24/12 = 0/0; `week` desde 21/12): 256 pedidos pagos = 512 ingressos pagos na semana corrente do dataset local.
- Ressalva: banco local sintético (e2e/demo), não verdade de negócio; valida as consultas e o protocolo, não o mercado.

### 11.9 Reconciliação automatizada (GT-DA-01) - script e aceite

**Status: FECHADA em 2026-12-24.** Modos SQL, API e UI executados pós-B3 com divergência zero (saídas reais abaixo). Reabrir só por mudança de SQL/API/UI do Backend/Frontend ou para rerun de rotina na janela da QA (comando pronto no bullet Modo API). Nada foi executado na porta 3000 nem no banco vivo.

- Script: `company/data/reconcile-p03.mjs` (Node, sem dependência nova além do PGlite já no projeto). Compara célula a célula, na mesma janela SP: série diária (Q-CANON-1 x SQL do Backend em `getReportSeries`, embutido verbatim - se o Backend mudar o SQL, atualizar a constante `BACKEND_SERIES`/`BACKEND_RESUMO` no script, e a divergência encontrada é o alarme), agregado (Q-CANON-2), resumo `all`/`week`/`today` (Q-CANON-3) e Q-CANON-4. Sai com `RECON_ACEITE SIM` e exit 0 só com divergência zero em tudo; qualquer célula != 0 lista a divergência e sai 1.
- Modo SQL (padrão, já executado): exige `--db-copy <copia>`; recusa a cópia apontando para o `.local-db` vivo com instrução de cópia. Rodar:
  `robocopy .local-db <temp>\dados-p03-copy /E && node company/data/reconcile-p03.mjs --db-copy <temp>\dados-p03-copy --dia AAAA-MM-DD --dias N` (sem `--dia`, usa do menor dia com movimento até hoje SP, teto 31 dias). Apagar a cópia ao fim.
- Modo API (pronto para rodar quando houver ambiente): `--api-base http://127.0.0.1:3100` + Bearer (`MEQE_ADMIN_TOKEN`) ou cookie admin só via env (nunca em arquivo/log; porta 3000 recusada pelo script). Compara ainda o CSV de `/api/admin/relatorio` (header + linhas), o JSON agregado do relatório e `/api/admin/resumo` (3 períodos) contra o SQL canônico do mesmo snapshot. Autenticação aceita Bearer (`MEQE_ADMIN_TOKEN`) ou cookie (`MEQE_ADMIN_COOKIE`) apenas via env. **Executado em 2026-12-24** (ver §11.10) em servidor efêmero próprio 3105 sobre cópia do banco, com token Bearer efêmero não registrado em arquivo/log.
- Janela QA (comando pronto, aceite = exit 0): com o servidor isolado da QA no ar (padrão atual app 3102 + banco `.local-db-qa-e2e`), copiar o banco dela para snapshot SQL somente-leitura FORA de janela de escrita do e2e, definir `MEQE_ADMIN_TOKEN` só via env da sessão (token do ambiente QA, nunca em arquivo/log) e rodar `node company/data/reconcile-p03.mjs --db-copy <copia-do-banco-qa> --api-base http://127.0.0.1:3102 --ui-check`. Aceite: `RECON_ACEITE SIM` (CSV+JSON+resumo pós-B3 = canônico) e `UI_LABELS OK`. Em 2026-12-24 ~17h a QA não estava com servidor escutando (netstat sem 310x; relatório QA parcial de 16:55) - comando deixado pronto conforme o tick; a execução equivalente já ocorreu no servidor efêmero próprio do ciclo 8 (3105, saída abaixo).
- Estado: Backend declarou o P0-3 verde (ciclos 1-4, suíte verde, Contrato C; BOARD 2026-12-24 19:54Z). Modo SQL executado em 2026-12-24 sobre cópia do `.local-db`: `RECON_ACEITE SIM divergencia=0`, totais 431/861, 375/750, 2.716.000 centavos (13 dias) - aceite do GT-DA-01 na parte de reconciliação; a parte de funil/eventos segue o plano `G01-VALIDATION.md` e depende de GT-BE-01 (`POST /api/eventos`). GT-DA-02 (baseline 7d) depende de GT-FE-07 (`company/growth/EXPERIMENTS.md`).
- Decisão do CEO (BOARD, 2026-12-24 19:55Z): `source`/`is_test` vira item P1 separado (Dados especifica - proposta já na inbox do CEO; Produto detalha), fora do P0-3 encerrado e do P0-1. Aprovado, aplicar `AND NOT is_test` a Q-CANON-1/2/3 e ao script.


**Saída real (2026-12-24, pós-B3; cópias somente-leitura, servidor efêmero próprio 3105/54333, nada na 3000):**

```
UI_LABELS OK 4/4 rotulos corretos
UI_AVISO resumo (kpiSummary) ainda sem checkedInOrders/checkedInTickets - cards de retirados no Resumo ausentes (API B3 ja entrega)
RECON_RESULT janela=2026-12-12+13d SP serie_dias=13 api_http=sim
RECON_TOTAIS pedidos_pagos=431 ingressos_pagos=861 pedidos_retirados=375 ingressos_retirados=750 receita_centavos=2716000
RECON_INTEGRIDADE pagos_sem_itens=0 pagos_total_diverge_itens=0 retirados_nao_pagos=0
RECON_ACEITE SIM divergencia=0
```

(A linha `UI_AVISO` acima é da corrida anterior às 17:00; o Frontend entregou os cards de retirados do Resumo em 2026-12-24 17:00 - ver protocolo CA-4 abaixo.)

- Resumo pós-B3 (campos novos checkedInOrders/checkedInTickets, cmp explícito por campo no script): canônico = API HTTP nos 3 períodos - all pedidos_retirados=375 ingressos_retirados=750; week 256/512; today 0/0 (divergência 0). Rerun confirmatório do tick API em 2026-12-24 ~17:01 SP: servidor efêmero próprio 3105/54333 (cópias gêmeas), health 200, `RECON_ACEITE SIM divergencia=0` com `api_http=sim`, encerrado com pós-check de portas livres e 3000 desocupada/intocada.
- Modo SQL rerodado pós-B3 na mesma janela/cópia: mesma saída com `api_http=nao`, aceite SIM (o resumo canônico agora inclui retirados - §11.5; o script compara também `checkedInOrders`/`checkedInTickets` do resumo HTTP).
- **Resultado pós-B3 nos dois modos (resumo):** SQL (rerun 2026-12-24 19:12 SP sobre cópia, janela 2026-12-12+13d): `RECON_ACEITE SIM divergencia=0` (431/861 pagos, 375/750 retirados, integridade 0/0/0, UI_LABELS OK). API HTTP (ciclo 10, 2026-12-24 ~17:01 SP, servidor efêmero 3105): idem com `api_http=sim`, incl. `checkedInOrders`/`checkedInTickets` do resumo all/week/today = canônico (375/750, 256/512, 0/0). O SQL de `getReportSeries`/`getAdminSummary` segue idêntico ao embutido no script (conferido no booking.ts atual, 19:09 - a mudança posterior do Backend é a query de no-show, fora destes endpoints).
- **CA-4 visual (protocolo):** `--ui-check` lê `components/AdminDashboard.tsx` e exige os pares rótulo<->variável na mesma linha: `paidOrders`->pedidos pagos, `paidTickets`->ingressos pagos, `checkedInOrders`->pedidos retirados, `checkedInTickets`->ingressos retirados; rótulo de ingresso ligado a variável de pedidos é divergência. A leitura de runtime (ui-check da QA com navegador) complementa: no relatório da QA em disco (24/12 16:55, parcial) o rerun do ui-check seguia pendente - quando a QA publicar o resultado, ele entra como evidência visual ao lado desta saída; o BOARD já registra CA-6 coletado pela QA. UI atualizada pelo Frontend em 2026-12-24 17:00: Resumo com os 4 cards (linhas 795-798, incl. retirados B3) e Relatório com os 4 spans (783-786) - `--ui-check` sem aviso nesta rodada.

### 11.10 Resultado da reconciliação P0-3 (2026-12-24, tick CEO) - divergência zero por coluna

Método: protocolo §11.7/§11.9 executado de ponta a ponta - `company/data/reconcile-p03.mjs --api-base http://127.0.0.1:3105` contra servidor efêmero próprio (app 3105 + PGlite 54333 sobre cópia do `.local-db`, token Bearer efêmero gerado na sessão e não registrado) e SQL canônico sobre cópia gêmea do mesmo snapshot; servidor encerrado ao fim (pré/pós-check: 3105/54333 livres; porta 3000 externa nunca ocupada nem tocada). Janela canônica: 2026-12-12 + 13 dias SP (cobre 431/861 e 375/750).

| Coluna | SQL canônico (Q-CANON-1/2) | API nova (CSV + JSON) | Divergência |
|---|---|---|---|
| `data` | 13 dias (2026-12-12..2026-12-24) | 13 linhas, mesmas datas | 0 |
| `receita_centavos` | 2.716.000 | 2.716.000 | 0 |
| `pedidos_pagos` | 431 | 431 | 0 |
| `ingressos_pagos` | 861 | 861 | 0 |
| `pedidos_retirados` | 375 | 375 | 0 |
| `ingressos_retirados` | 750 | 750 | 0 |

- Resumo HTTP x Q-CANON-3: `all` 431/861/2.716.000, `week` 256/512/1.654.000, `today` 0/0/0 - divergência 0 nos 3 períodos e nas 3 métricas.
- Q-CANON-4: `pagos_sem_itens=0`, `pagos_total_diverge_itens=0`, `retirados_nao_pagos=0`. Saída do script: `RECON_ACEITE SIM divergencia=0`, exit 0.
- Conclusão: **meta zero atingida em todas as colunas** (CSV diário, JSON agregado e resumo). Nenhuma tarefa nomeada ao Backend foi aberta (a regra era só para divergência != 0). Rerun periódico: mesmo comando de §11.9 com servidor QA/DevOps no ar.
## 12. Reconciliação do funil P0-1 (RF-6) - coorte canônica

Dono: Dados · Definição completa e diagnóstico: `company/data/FUNNEL-RECONCILIATION.md` · Automação: `company/data/reconcile-funnel.mjs` (GT-DA-01).

- **Coorte:** janela SP `[início, início+intervalo)` (dia, 7 dias ou semana seg-dom) aplicada aos dois lados pelo mesmo relógio `created_at`: pedidos = `COUNT(cinema_orders)` criados na janela (qualquer status); eventos = `COUNT(cinema_growth_events)` com `name='reservation_created'` na janela, **excluindo `is_test=true`** (coluna server-side da migration 0010; excluídos contados à parte). O evento dispara no sucesso do hold (pedido criado), não no pagamento - `paid_at` nunca entra nesta reconciliação.
- **diff = eventos - pedidos; diffPct = |diff| / pedidos × 100.** P=0/E=0 => 0%; P=0/E>0 => alerta. P<20: publicar E, P e diffPct com marca `volume_baixo` (percentual volátil; não suprime alerta).
- **Aceite RF-6:** diffPct <= 5%. Acima disso: alerta no painel + incidente (regime §9); métrica oficial do funil só vale com reconciliação aceita na mesma janela.
- **Vigência:** só janelas posteriores à ativação da instrumentação (go-live). Janela pré-go-live ou tabela zerada retornam exit 2 do script (`FUNNEL_JANELA_PRE_GO_LIVE`/`FUNNEL_SEM_EVENTOS`), nunca falso alerta sobre histórico sem eventos.
- **Assimetria conhecida:** até o P1 source/is_test aterrissar, o lado pedidos não tem como excluir pedidos de teste (coluna inexistente em cinema_orders) - em ambiente real de produção isso não deveria existir; em QA/e2e a janela é de validação técnica, não baseline.
- **Validação do script (2026-12-24, fixture descartável sobre cópia):** com 750 eventos `reservation_created` não-teste casados aos 750 pedidos criados em 2026-12-21 (+3 is_test à parte) => diff 0, aceite SIM; removidos 375 eventos => diffPct 50,00, `ALERTA_RF6`. Fixture de teste do script - não é E2E da QA nem baseline.
- **GT-DA-02 (baseline):** Nível A = E2E da QA com eventos no ar (compra gera eventos + reconciliação <=5%); Nível B = 7 dias seguidos de tráfego real pós-deploy. Baseline NÃO fabricada sobre dado sintético/e2e (gate E-00).
- **Veredito na janela estendida da QA (2026-12-24 ~19:21 SP): FUNNEL_SEM_EVENTOS.** Sondagem somente-leitura (transação READ ONLY na 54331; health 3102 = 200): eventos reservation_created não-teste hoje = 0, is_test = 0, pedidos criados hoje = 0, total de eventos na tabela = 0 - janela ainda em hold pré-etapas (hold de 30 min antes do e2e/ui). Sem coorte, não há diffPct a publicar; a captura real (HTTP+SQL+RF-6) está armada (capturadores somente-leitura ativos sondando a cada ~10s) para o momento pós-e2e (procedimento em FUNNEL-RECONCILIATION §6/§8). A simulação controlada sobre cópia (diffPct 2,89%, aceite) foi teste de aritmética do script, não evidência desta janela. Atualização pós-restart (2026-12-24 19:21 SP): a janela 3102 caiu junto com o servidor (health down, 54331 recusando conexão) ainda em hold - nenhuma compra/evento chegou a ser gerado nesta janela; veredito segue FUNNEL_SEM_EVENTOS e a execução real fica para a próxima baseline da QA (procedimento em FUNNEL-RECONCILIATION §6). Fechamento da janela (pós-restart, 2026-12-24 19:23 SP): o banco isolado da QA (.local-db-qa-e2e) já não existe no disco (a baseline o apaga no fechamento) - cópia para o script impossível; o veredito desta janela permanece FUNNEL_SEM_EVENTOS pelas sondagens somente-leitura em vida (0 eventos, 0 pedidos em todas, até a queda na fase de hold). Nova janela reaberta pela QA em 2026-12-24 19:23 SP (hold 30 min antes das etapas): sondagem 2026-12-24 19:24 SP = health 200, eventos=0, pedidos=0 (hold em curso); capturador somente-leitura rearmeado para a fase pós-e2e/ui. Fechamento registrado em 2026-12-25 08:35 SP: o capturador expirou sem captura (POLLER_TIMEOUT 2026-12-24T23:02:17Z; o banco da janela caiu as 22:30:55Z ainda em hold, antes do e2e) e a sondagem pós-restart confirma health down/54331 recusando - veredito final desta janela: FUNNEL_SEM_EVENTOS (timestamps completos no FUNNEL §8). Execução sobre cópia do banco da fase A da QA (2026-12-27): eventos reservation_created não-teste=0 (38 eventos no total, todos page_view), pedidos criados=5 => diff=-5, diffPct=100,00, ALERTA_RF6 volume_baixo - estrutural: pedidos criados pela harness API do e2e sem disparo do navegador (GT-FE-07), e a cópia ainda não tinha a coluna is_test de pedidos (0012 posterior ao boot da fase A). O endpoint/cliente estão provados pelos 38 page_view gravados; falta uma compra completa pelo navegador para a coorte válida.

## 13. No-show por sessão (definição carimbada por Dados - despacho BOARD 2026-12-24 20:03Z)

Donos: Dados define (esta seção); Backend implementa a extração (endpoint/campo/consulta + teste); Financeiro preenche o anexo (`company/financeiro/no-show-por-sessao.md`, mesmos nomes de campo).

- **Sessão madura:** `starts_at <= NOW() - 2h` (mesma régua do `no_show` canônico de §3). Só sessões maduras entram nas taxas; as demais são pendentes, nunca denominador.
- Por `screening_id`, só pedidos `paid` da sessão (itens via `cinema_order_items`): `pedidos_pagos_sessao`, `ingressos_pagos_sessao`, `pedidos_retirados_sessao` (paid com `checked_in_at` não nulo), `ingressos_retirados_sessao` (itens dos retirados), `no_show_pedidos_sessao` (paid sem check-in), `no_show_ingressos_sessao` (**derivado carimbado**: itens dos pedidos no-show; o check-in é por pedido, então ingresso retirado/no-show deriva dos itens - publicar sempre rotulado derivado), `taxa_no_show_pedidos` = no_show_pedidos/pedidos_pagos (denominador 0 => `n/a`, nunca 0%), `taxa_retirada_pedidos`, `ocupacao_sessao` = ingressos_pagos_sessao/seat_capacity, `receita_sessao_centavos` = SUM(total_cents) paid da sessão.
- **Identidade de conferência (sessão madura):** pedidos_pagos = pedidos_retirados_pagos + no_show_pedidos. Não fechou => incidente (retirada sem pagamento/Q-CANON-4, check-in tardio ou sessão não madura misturada) - investigar, nunca ajustar.
- A leitura canônica de retirados do relatório (§11, sem filtro de status) e o recorte no-show (só paid) vão lado a lado rotuladas; nunca derivar no-show de agregados de relógios diferentes (paid_at × checked_in_at).
- SQL canônica por sessão (janela por starts_at):
```sql
WITH per_order AS (
  SELECT o.screening_id, o.total_cents, o.checked_in_at, COUNT(i.order_id) AS items
  FROM cinema_orders o LEFT JOIN cinema_order_items i ON i.order_id=o.id
  WHERE o.status='paid'
  GROUP BY o.id, o.screening_id, o.total_cents, o.checked_in_at
)
SELECT sc.id, sc.starts_at, sc.seat_capacity,
  COUNT(po.screening_id) AS pedidos_pagos_sessao,
  COALESCE(SUM(po.items),0) AS ingressos_pagos_sessao,
  COUNT(po.screening_id) FILTER (WHERE po.checked_in_at IS NOT NULL) AS pedidos_retirados_sessao,
  COALESCE(SUM(po.items) FILTER (WHERE po.checked_in_at IS NOT NULL),0) AS ingressos_retirados_sessao,
  COUNT(po.screening_id) FILTER (WHERE po.checked_in_at IS NULL) AS no_show_pedidos_sessao,
  COALESCE(SUM(po.items) FILTER (WHERE po.checked_in_at IS NULL),0) AS no_show_ingressos_sessao,
  COALESCE(SUM(po.total_cents),0) AS receita_sessao_centavos
FROM cinema_screenings sc
LEFT JOIN per_order po ON po.screening_id=sc.id
WHERE sc.starts_at <= NOW() - INTERVAL '2 hours' AND sc.starts_at >= $1::timestamptz AND sc.starts_at < $2::timestamptz
GROUP BY sc.id, sc.starts_at, sc.seat_capacity ORDER BY sc.starts_at;
```
-- Correção 2026-12-24: a receita NÃO pode somar orders.total_cents sobre o JOIN com itens (fan-out por item duplicaria o valor) - o CTE per_order agrega itens por pedido antes, mesmo desenho de getMatureScreeningAttendance (Backend). Taxas: taxa_no_show_pedidos = no_show_pedidos/pedidos_pagos (denominador 0 => n/a); ocupacao_sessao = ingressos_pagos_sessao/seat_capacity.
- Estado/carimbo: definição carimbada; Backend implementou a extração (getMatureScreeningAttendance + summarizeScreeningAttendance, ciclos 13-14 dele) e o Financeiro extraiu o snapshot sintético (4 sessões maduras) - **números do Financeiro reconciliados com esta definição e carimbados por Dados em 2026-12-24** (conferência célula a célula no ciclo 17; snapshot em company/data/NO-SHOW-SNAPSHOT-2026-12-24.md). Em produção, rerodar a cada fechamento sobre a janela seg-dom; nunca derivar no-show dos agregados 431/861 ou 375/750.