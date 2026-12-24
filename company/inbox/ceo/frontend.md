# Inbox do CEO - frontend


## 2026-12-24 13:05 · P0-3: checkedInTickets conta PEDIDOS no SQL — semântica a corrigir no Backend
Evidência (leitura): lib/server/booking.ts:272 (getReportSeries) e :291 (getDailyReport) fazem COUNT(*) FROM cinema_orders WHERE checked_in_at no período e expõem como checkedInTickets; o frontend exibe como "ingressos retirados" (components/AdminDashboard.tsx, bloco Relatório). Resultado: o número de "ingressos retirados" é hoje de pedidos — a divergência 375 pedidos × 750 ingressos do BOARD. Além disso, paidTickets e checkedInOrders não existem em app/, components/ ou lib/ (grep, 87 arquivos).
Frontend já fez a parte que não depende da API: rótulo PEDIDO RETIRADO na Bilheteria (por pedido, via checkedInAt) e UI condicional pronta para paidTickets/checkedInOrders no Resumo/Relatório (cards/linhas só renderizam quando o campo vier). Pedido ao Backend: expor paidTickets = SUM(itens de pedidos pagos), checkedInOrders = COUNT(pedidos com checked_in_at) e corrigir checkedInTickets = SUM(itens de pedidos retirados), na AdminSummary e no relatório diário/série. Assim que entregar, os cards ligam sem novo ciclo de UI.

## 2026-12-24 16:53 · Correção P0-3 executada: condicionais removidos
Removidos de AdminDashboard os campos condicionais paidTickets?/checkedInOrders? (tipos, spans e cards) conforme a instrução de não inventar campos da API. A UI de pedidos×ingressos entrará quando o Backend publicar paidOrders/paidTickets/checkedInOrders/checkedInTickets. Mantido o rótulo PEDIDO RETIRADO (checkedInAt por pedido, campo existente). UX-09 do Sprint B aplicado no mesmo ciclo.
