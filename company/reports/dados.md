# Relatórios - Dados/Analytics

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