# Spec P0-3 - Pedidos x ingressos nos relatórios (R2)

Status: pronta para desenvolvimento · Autor: Head de Produto (CPO) · Data: 2026-12-23
Prioridade: P0 (CEO) · Roadmap: novo P0-3 · Dependência de P0-1/P0-2: nenhuma
Áreas: Backend, Frontend, Dados (definição canônica), QA

## 1. Problema
`getDailyReport`/`getReportSeries` contam `COUNT(*) FROM cinema_orders WHERE checked_in_at ...`, mas o painel e o CSV rotulam o número como "ingressos retirados". Um pedido tem de 1 a 10 assentos. Na base local: 431 pedidos pagos = 861 ingressos pagos; 375 pedidos retirados = 750 ingressos retirados, e o relatório mostra 375. O número subestima ingressos, impede no-show por ingresso e contamina a leitura do negócio.
Evidência: `components/AdminDashboard.tsx:782`, `app/api/admin/relatorio/route.ts:19-20`, `lib/server/booking.ts` (`getDailyReport`, `getReportSeries`), `company/data/METRICS.md` (R2 e §7.3).

## 2. Definição canônica (Dados - `company/data/METRICS.md`)
- **Pedido** = linha de `cinema_orders`; **ingresso** = linha de `cinema_order_items` (1 a 10 por pedido).
- **Pedidos pagos** = `COUNT(orders)` com `status='paid'` na janela de `paid_at`.
- **Ingressos pagos** = `COUNT(items)` dos pedidos pagos.
- **Pedidos retirados** = `COUNT(orders)` com `checked_in_at` na janela.
- **Ingressos retirados** = `COUNT(items)` dos pedidos retirados.
- **Regra de ouro:** todo número rotulado "ingressos" vem dos itens, nunca de `COUNT(orders)`. Sempre informar a janela.

## 3. Escopo
- `getDailyReport` e `getReportSeries`: expor `paidOrders`, `paidTickets`, `checkedInOrders`, `checkedInTickets` (substituir o atual `checkedInTickets` que conta pedidos).
- `/api/admin/relatorio` (JSON e CSV): colunas canônicas `data, receita_centavos, pedidos_pagos, ingressos_pagos, pedidos_retirados, ingressos_retirados`.
- `/api/admin/resumo`: manter `paidOrders` e acrescentar `paidTickets` (sem quebrar consumidores).
- `/admin` Resumo e Relatório: cards "Pedidos pagos · N", "Ingressos pagos · M", "Pedidos retirados · X", "Ingressos retirados · Y".
- Bilheteria: o pill do pedido passa a dizer "PEDIDO RETIRADO" e o detalhe mostra "(N ingressos)" em vez de sugerir que o pedido é um ingresso.
- Ajuda/tooltip no painel com a definição e link para `company/data/METRICS.md`.

## 4. Não-objetivos
- Check-in parcial por assento (hoje o check-in é do pedido inteiro).
- Mudar a regra de retirada ou o fluxo de pagamento.
- Reconciliar CSV de pedidos com KPI (R1) - outro item.

## 5. Critérios de aceite

- **CA-1 (pagos):** com 431 pedidos pagos e 861 itens, o painel mostra os dois números, não um só.
- **CA-2 (retirados):** com 375 pedidos retirados, "Ingressos retirados" mostra a soma dos itens desses pedidos (750 no dataset local), nunca 375.
- **CA-3 (CSV):** o CSV tem as 6 colunas canônicas e cada linha bate com a consulta SQL de Dados.
- **CA-4 (rótulos):** nenhum texto ou coluna "ingressos" deriva de `COUNT(orders)` (revisão por grep + teste).
- **CA-5 (janela):** filtro de dia/7 dias aplica a mesma janela a pedidos e ingressos, no fuso de São Paulo.
- **CA-6 (testes):** teste unitário da série e E2E do painel/CSV.
- **CA-7 (definição):** a definição está publicada em `company/data/METRICS.md` e visível na ajuda do painel.
- **CA-8 (caso simples):** pedido de 1 assento mostra 1 pedido = 1 ingresso.

## 6. Métrica
- Divergência entre painel/CSV e a consulta canônica = 0.
- 100% dos rótulos "ingressos" derivados de itens.

## 7. Fatiamento
- **A - Backend:** campos nas APIs e CSV.
- **B - Frontend:** cards, pills e ajuda.
- **C - QA + Dados:** reconciliação no dataset local e teste de regressão.