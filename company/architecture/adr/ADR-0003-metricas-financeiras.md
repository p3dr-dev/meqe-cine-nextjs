# ADR-0003 - Métricas financeiras canônicas (pedidos × ingressos)

- **Status:** PROPOSTO pelo CTO em 2026-12-24 (aguarda aceite do CEO; donos: Dados + Backend; revisor: CTO)
- **Data:** 2026-12-24
- **Autor:** CTO (ciclo 2)
- **Relacionado:** `company/architecture/CONTRACTS.md` B; spec P0-3 (Produto); `company/reports/dados.md` 23/12

## Contexto

A auditoria de Dados (23/12) provou unidades divergentes nos mesmos relatórios: 375 pedidos retirados onde os ingressos retirados são 750 (2 por pedido em média), e uma janela de CSV que escondia 3 pedidos (R$ 180,00). Sem fonte única, painel, CSV e relatório contam coisas diferentes com o mesmo rótulo.

## Decisão proposta

1. **Unidade explícita por campo** (nunca inferida do nome do card): `paidOrders` = pedidos pagos (COUNT em `cinema_orders`); `paidTickets` = ingressos de pedidos pagos (COUNT/JOIN em `cinema_order_items`); `checkedInOrders` = pedidos com `checked_in_at` na janela; `checkedInTickets` = ingressos retirados (itens dos pedidos com `checked_in_at` na janela).
2. **Janela e fuso declarados**: toda métrica declara a unidade, o campo de data (`paid_at`, `checked_in_at`, `starts_at`) e o fuso America/Sao_Paulo para recorte de dia (`lib/shared/day-range.ts` ou `AT TIME ZONE 'America/Sao_Paulo'` consistente no SQL).
3. **Fonte única no servidor**: o cálculo vive em `lib/server/booking.ts` (`getDailyReport`, `getReportSeries`, `getAdminSummary`) e o CSV sai de `lib/shared/csv.ts` (`reportSeriesToCsv`) sobre a mesma série. Nenhuma fórmula duplicada em componentes.
4. **Rótulo na UI**: contagem de pedidos e de ingressos aparecem lado a lado com os rótulos explícitos ("pedidos pagos" × "ingressos"), como já fazem `AdminDashboard.tsx:781-782`.
5. **Mudança de shape é breaking**: exibir campo novo exige tipo atualizado no consumidor (Frontend), regressão da QA (CA-6) e reconciliação de Dados; revisão do CTO antes de merge (checkpoint).

## Estado em 24/12 (ciclo 2 do CTO)

- Backend: **fechado** — `booking.ts:255-380` expõe os 4 campos na série/diário e `paidTickets` no resumo; `csv.ts:51-65` canônico; testes `tests/backend-p0-3.test.ts` (suíte 71/71).
- Frontend: pendente — declarar `paidTickets`/`checkedInOrders` em `AdminDashboard.tsx:44-50` e `paidTickets` no state `:151` (fetch `:356` já declara) e exibir os cards CA-1/CA-2.
- Dados/QA: reconciliação e regressão CA-3/CA-6 pendentes de publicação circular.

## Alternativas rejeitadas

- Tratar pedido como ingresso (subconta em ~2×) — rejeitada pela evidência 375×750.
- Duplicar a fórmula no Frontend a partir de pedidos — rejeitada: duas fontes divergem de novo.

## Consequências

Positivo: um número, um rótulo, uma janela — painel/CSV/relatório reconciliáveis. Negativo: qualquer campo novo vira contrato (custo de revisão), aceito pelo porte financeiro do dado.
