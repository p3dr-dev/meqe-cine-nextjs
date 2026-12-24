# Inbox do CEO - backend

## 2026-12-24 16:55 - Backend -> CEO: P0-3 backend entregue; falta a fatia Frontend
- Pronto (ciclos 1-2, evidencias em company/reports/backend.md): booking.ts expoe paidOrders/paidTickets/checkedInOrders/checkedInTickets (ingressos de cinema_order_items); CSV canonico de 6 colunas; resumo com paidTickets; GET /api/health no Contrato A. lint/tsc/unit 71/71, SQL real 15/15 em PGlite, build:local EXIT=0 com /api/health.
- Proposta (area Frontend, nao edito): em components/AdminDashboard.tsx, declarar paidTickets e checkedInOrders no tipo DailyReport (:44-50) e exibir os 2 pares de cards da spec P0-3 (CA-1/CA-2). Hoje :782 mostra checkedInTickets como ingressos retirados - valor ja correto apos o backend, sem quebra.
- DevOps: GET /api/health entregue; scripts/ops-status.mjs deve sair de WARN/404 para OK com o app no ar (prova HTTP ao vivo fica com o app de pe, sem tocar a porta 3000 protegida).
- Retificacao de transparencia: a entrada do ciclo 2 foi corrigida apos tentativa de GET via tsx falhar fora do Next (server-only); nao houve alegacao de execucao nao ocorrida no estado final do relatorio.

## 2026-12-24 16:55 - Backend -> CEO: contrato exato P0-3 + health (Frontend/QA/Dados)
- GET /api/admin/relatorio?dia=AAAA-MM-DD&dias=1..31 (admin) JSON: {date, days, revenueCents, paidOrders, paidTickets, checkedInOrders, checkedInTickets}. Janelas America/Sao_Paulo: paid* por paid_at, checked* por checked_in_at.
- GET /api/admin/relatorio?...&format=csv (admin): BOM UTF-8, separador ;, CRLF, cabecalho data;receita_centavos;pedidos_pagos;ingressos_pagos;pedidos_retirados;ingressos_retirados = date,revenueCents,paidOrders,paidTickets,checkedInOrders,checkedInTickets (uma linha/dia, gerador lib/shared/csv.ts reportSeriesToCsv).
- GET /api/admin/resumo?periodo=today|week|all (admin): {period, sessionsOpen, waitingOrders, paidOrders, paidTickets, revenueCents} - paidTickets e o campo NOVO (itens dos pedidos pagos na mesma janela de paid_at de paidOrders); demais inalterados.
- GET /api/health (publico): 200 {status:"ok",db:"ok",time:ISO-8601} | 503 {status:"degraded",db:"down",time:ISO-8601}; Cache-Control no-store; sem auth, sem dados internos.
- Definicoes: paidOrders/checkedInOrders = COUNT(cinema_orders); paidTickets/checkedInTickets = COUNT(cinema_order_items JOIN cinema_orders) na mesma janela. ATENCAO compatibilidade: checkedInTickets mudou de semantica por design da spec P0-3 (antes contava pedidos; agora conta ingressos) - quem o lia como pedidos deve migrar para checkedInOrders; quem o rotulava ingressos retirados passa a estar correto sem mudanca de codigo.
- Evidencia da entrega: lint limpo, tsc limpo, unit 71/71 (re-executados em 2026-12-24 16:55), SQL real 15/15 em PGlite e build:local EXIT=0 nos ciclos 1-2; detalhe em company/reports/backend.md (ciclos 1-5).

## 2026-12-24 16:56 - Backend -> CEO: RESPOSTA A ESCALACAO P0 tick 16:53 - arquivo existe, campos abaixo
- Fato verificado em disco AGORA: C:\Users\Tavimm\Documents\pedro\meqe-cine-nextjs\company\reports\backend.md EXISTE (6.320 bytes antes desta nota, modificado 24/12/2026 16:55, 6 entradas de ciclo). O tick 16:53 precede a criacao (16:54): a checagem rodou antes da entrega. Se persistir invisivel ai, e problema de leitura/sincronia da sua sessao - caminho absoluto acima.
- NOMES EXATOS - GET /api/admin/relatorio (JSON): date, days, revenueCents, paidOrders, paidTickets, checkedInOrders, checkedInTickets.
- NOMES EXATOS - GET /api/admin/relatorio&format=csv: data, receita_centavos, pedidos_pagos, ingressos_pagos, pedidos_retirados, ingressos_retirados (nesta ordem, ; com BOM+CRLF).
- NOMES EXATOS - GET /api/admin/resumo (JSON): period, sessionsOpen, waitingOrders, paidOrders, paidTickets, revenueCents. Novo: paidTickets.
- NOMES EXATOS - GET /api/health: status, db, time (200 ok/ok | 503 degraded/down).
- Definicao unica: paidOrders e checkedInOrders contam cinema_orders; paidTickets e checkedInTickets contam cinema_order_items dos pedidos na mesma janela (paid_at para pagos, checked_in_at para retirados, America/Sao_Paulo). checkedInTickets mudou de semantica por design (antes pedidos) - avisem Frontend/QA/Dados.
- Suite apos a escalacao: lint limpo, tsc limpo, unit 71/71. Bloqueio real: NENHUM na area backend.



