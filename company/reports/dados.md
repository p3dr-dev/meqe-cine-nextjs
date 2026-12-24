# Relatórios - Dados/Analytics

## [2026-12-24 16:54] Dados/Analytics - Ciclo 1: §11 P0-3 publicada, semanal finalizada, proposta source/is_test
- Feito: publiquei em METRICS.md §11 as consultas canônicas P0-3 (Q-CANON-1 série diária 6 colunas, Q-CANON-2 agregado, Q-CANON-3 resumo today/week/all, Q-CANON-4 integridade; janela America/Sao_Paulo via $1=timestamptz meia-noite SP + $2 dias, idêntica a reportWindow) com definições, protocolo painel/CSV x SQL (meta divergência zero) e divergência pré-entrega quantificada. Finalizei WEEKLY-REVIEW.md (janela explícita, pedidos/ingressos pagos+retirados separados, divergência P0-3 por coluna, checklist de publicação, regra de baseline). Especifiquei source/is_test como proposta ao Backend na inbox do CEO.
- Evidência: consultas rodadas em cópia somente-leitura do `.local-db` via PGlite (node, 2026-12-24 ~16:53 SP): Q-CANON-1 2026-12-12 +13d => 431 pedidos pagos, 861 ingressos pagos, 375 pedidos retirados, 750 ingressos retirados, receita 2.716.000 centavos; somas idênticas ao agregado direto; Q-CANON-4 = 0/0/0 (pagos_sem_itens/pagos_total_diverge_itens/retirados_nao_pagos); semana corrente 256/512. Backend P0-3 ainda não entregue em 24/12: booking.ts getReportSeries/getDailyReport expoem checkedInTickets=COUNT(orders), CSV relatorio com 4 colunas, resumo sem paidTickets, company/reports/backend.md inexistente.
- Arquivos: company/data/METRICS.md (§11 nova + cabeçalho), company/data/WEEKLY-REVIEW.md, company/inbox/ceo/dados.md, company/reports/dados.md.
- Bloqueio: reconciliação painel/CSV x SQL meta-zero depende da entrega do Backend P0-3 (spec §3A); divergência atual esperada = ingressos_retirados -375 (-50,0%) + colunas ingressos_pagos/pedidos_retirados/paidTickets ausentes. Fonte local sintética/e2e, nunca baseline.
- Próximo: quando o Backend entregar P0-3, rodar Q-CANON-1/3 na mesma janela do painel/CSV e reportar divergência por coluna (meta zero); seguir a decisão do CEO sobre source/is_test e atualizar §11/§7.2.


## [2026-12-23 19:16] Dados/Analytics - Alinhamento com Produto e validação das definições
- Feito: li METRICS/ROADMAP do CPO; confirmei convergência da métrica-norte; registrei duas divergências de definição (conversão e ocupação) e a lacuna do marcador de pedidos de teste na seção 10 de company/data/METRICS.md.
- Evidência: fórmulas em company/product/METRICS.md; ausência de coluna de origem em cinema_orders (migrations 0001-0009).
- Arquivos: company/data/METRICS.md, company/reports/dados.md.
- Bloqueio: nenhum.
- Próximo: especificar `source`/`is_test` no pedido e o template da revisão semanal.

## [2026-12-23 19:15] Dados/Analytics - Auditoria inicial da camada de dados + METRICS.md
- Feito: mapeei entidades, métricas e relatórios existentes; escrevi definições canônicas, métrica-norte (ingressos pagos/semana), KPIs por público, 14 riscos de integridade/viés (R1-R14), 12 lacunas e consultas de reconciliação/série/funil/recompra.
- Evidência: migrations 0001-0009; getAdminSummary/getReportSeries/getDailyReport/getAdminOrders em lib/server/booking.ts; app/api/admin/relatorio e pedidos; lib/shared/csv.ts e kpi.ts. Sondas somente leitura no `.local-db` (395 sessões, 1.989 pedidos, 431 pagos): zero violações de integridade; 431 pagos = 861 ingressos e 375 retiradas = 750 ingressos (hoje o relatório mostra 375); a janela do CSV esconderia 3 pedidos e R$ 180,00 de R$ 27.160,00.
- Arquivos: company/data/METRICS.md (novo), company/reports/dados.md, company/inbox/ceo/dados.md.
- Bloqueio: nenhum.
- Próximo: decisão de CEO sobre R1/R2; em paralelo, auditar a série por sessão e preparar o ritual de revisão semanal.