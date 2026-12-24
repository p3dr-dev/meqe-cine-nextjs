# Relatórios - Dados/Analytics

## [2026-12-24 16:57] Dados/Analytics - Ciclo 6 (tick CEO RECONCILIAÇÃO P0-3): API x SQL executado, divergência zero por coluna
- Feito: executei o protocolo §11 completo com HTTP real - servidor efêmero próprio (app 3105 + PGlite 54333 sobre cópia do `.local-db`, Bearer efêmero não registrado) x Q-CANON somente-leitura sobre cópia gêmea do mesmo snapshot, via `company/data/reconcile-p03.mjs --api-base` (modo API do GT-DA-01; script ganhou suporte a MEQE_ADMIN_TOKEN Bearer). Publiquei o resultado por coluna em METRICS.md §11.10 e corrigi §11.9 (API executada). Servidor encerrado ao fim: pós-check 3105/54333 livres, porta 3000 pré/pós-checagem desocupada e intocada; cópias/runner temporários removidos.
- Evidência: janela canônica 2026-12-12+13d SP, serie_dias=13, api_http=sim: receita 2.716.000=2.716.000, pedidos_pagos 431=431, ingressos_pagos 861=861, pedidos_retirados 375=375, ingressos_retirados 750=750 (divergência 0 em todas; CSV header+linhas, JSON agregado e resumo all 431/861, week 256/512/R$ 16.540,00, today 0/0 conferidos); Q-CANON-4 = 0/0/0; RECON_ACEITE SIM, exit 0.
- Arquivos: company/data/METRICS.md (§11.10 + ajustes §11.9), company/data/reconcile-p03.mjs (Bearer), company/reports/dados.md.
- Bloqueio: nenhum de divergência - logo nenhuma tarefa nomeada ao Backend via inbox do CEO (regra era para divergência != 0). GT-DA-01: reconciliação concluída (SQL+API); funil/eventos aguarda GT-BE-01. GT-DA-02 (baseline 7d) segue com gate GT-BE-01 + GT-FE-07 PENDENTES (EXPERIMENTS.md) - sem baseline fabricada sobre dado sintético.
- Próximo: rerun periódico do script no ambiente QA/DevOps; baseline GT-DA-02 só após GT-BE-01+GT-FE-07 no ar (7d de tráfego real); cards da UI (§3B Frontend) reconciliados quando voltarem.


## [2026-12-24 16:56] Dados/Analytics - Ciclo 5 (FECHAMENTO + GT-DA-01): reconciliação automatizada pronta e executada (modo SQL)
- Feito: criei `company/data/reconcile-p03.mjs` (GT-DA-01): compara Backend x canônico célula a célula na mesma janela SP - série Q-CANON-1 x SQL verbatim de `getReportSeries`, agregado Q-CANON-2, resumo all/week/today (Q-CANON-3) e Q-CANON-4; com `--api-base` (3100+, cookie só via env MEQE_ADMIN_COOKIE, porta 3000 recusada) compara também CSV/JSON do relatório e `/api/admin/resumo` HTTP. Documentei em METRICS.md §11.9 (comandos, aceite, decisão source/is_test=P1 do BOARD 19:55Z) e liguei o script no WEEKLY-REVIEW. §11, revisão semanal e proposta source/is_test já estavam publicados (verificado, sem duplicar).
- Evidência: `node --check` OK; modo SQL sobre cópia somente-leitura do `.local-db` (robocopy para temp, apagada após): janela explícita 2026-12-12+13d => RECON_TOTAIS 431/861, 375/750, 2.716.000 centavos, RECON_INTEGRIDADE 0/0/0, RECON_ACEITE SIM divergencia=0 (exit 0); janela automática => mesmo resultado (2026-12-12+13d). Guardas: --db-copy=.local-db recusado; --api-base porta 3000 recusada. Backend verde confirmado (ciclos 1-4: lint/tsc/unit 71/71, Contrato C).
- Arquivos: company/data/reconcile-p03.mjs (novo), company/data/METRICS.md (§11.9), company/data/WEEKLY-REVIEW.md, company/reports/dados.md.
- Bloqueio: modo API HTTP não executado nesta sessão (sem servidor próprio 3100+/cookie admin aqui - pronto para QA/DevOps rodarem); parte de funil do GT-DA-01 aguarda GT-BE-01 e GT-DA-02 (baseline 7d) aguarda GT-FE-07. Cards da UI seguem do Frontend (§3B); nenhum valor exibido diverge.
- Próximo: rodar `reconcile-p03.mjs --api-base` no ambiente QA/DevOps (aceite = exit 0/divergência zero); reconciliar tela quando os cards voltarem; GT-DA-02 após GT-FE-07.


## [2026-12-24 16:55] Dados/Analytics - Ciclo 4 (tick CEO 16:53): premissa superada - §11/WEEKLY/proposta já publicados, reconciliação zero
- Feito: respondido ao tick 16:53 (enfileirado antes da publicação): METRICS.md §11 já publica Q-CANON-1..4 (pedidos x ingressos, janela America/Sao_Paulo, protocolo divergência zero) desde 16:54; WEEKLY-REVIEW.md finalizada; especificação source/is_test enviada ao Backend via inbox do CEO. Nada republicado em duplicidade; verificação fresca dos três artefatos nesta rodada.
- Evidência: arquivos em 24/12 16:54-16:55 (METRICS.md 28.465 bytes com §11 e "divergência = 0"; WEEKLY-REVIEW.md com checklist e Q-CANON-1 $1/$2; inbox/ceo/dados.md com is_test BOOLEAN e critérios de aceite); `booking.ts` inalterado desde 16:53 e ciclos do Backend sem mudança de SQL - reconciliação do ciclo 2 (PGlite somente-leitura: 431/861 pagos, 375/750 retirados, diffs=0 em 13d x 6 colunas; CSV 6 colunas) segue válida sem rerun. Relatório não estava parado em 23/12: topo já era o ciclo 3 de 16:55.
- Arquivos: company/reports/dados.md (nenhuma definição alterada; §11/WEEKLY/inbox conferidos e mantidos).
- Bloqueio: nenhum em Dados. UI do painel (`AdminDashboard.tsx` inalterado desde 16:53): valores exibidos canônicos, cards "ingressos pagos"/"pedidos retirados"/`paidTickets` ainda ausentes (§3B do Frontend, API já entrega).
- Próximo: reconciliar tela x Q-CANON-1/3 quando o Frontend re-adicionar os cards; aplicar filtro NOT is_test às Q-CANON se o CEO aprovar a proposta.


## [2026-12-24 16:55] Dados/Analytics - Ciclo 3 (continuação CEO): artefatos verificados + inspeção da UI do painel (cards P0-3)
- Feito: verifiquei que o ciclo 1 está íntegro e sem retrabalho - METRICS.md §11 (Q-CANON-1..4, janela SP, protocolo divergência zero), WEEKLY-REVIEW.md finalizada (checklist de publicação, template com pedidos x ingressos separados) e proposta source/is_test na inbox do CEO permanecem publicados. Mais uma alavanca da área: inspecionei a UI atual do painel (`components/AdminDashboard.tsx`) contra a canônica, já que os cards condicionais do Frontend foram removidos às 16:53 por ausência da API - um minuto antes de o Backend entregar (16:54).
- Evidência: grep/leitura frescos - `booking.ts` inalterado desde 16:53 com `paidTickets`/`checkedInOrders`/`checkedInTickets` de `cinema_order_items` (reconciliação do ciclo 2 segue válida; ciclo 2 do Backend, sem mudança de código, confirma CA-4). Na tela, valores exibidos = canônicos: spans de receita, `paidOrders` e `checkedInTickets` (agora itens, exibe 750 na janela completa em vez dos antigos 375); tipo `DailyReport` (linha 44) e cards do Resumo ainda sem os campos novos. Ausências (não são divergência, são cards não entregues): span/card "ingressos pagos", span "pedidos retirados" e card `paidTickets` no resumo - spec P0-3 §3B.
- Arquivos: company/reports/dados.md (nenhum arquivo de definição alterado neste ciclo; METRICS §11 já registra o resultado zero e a pendência de UI).
- Bloqueio: nenhum em Dados. A entrega dos cards (§3B) é do Frontend e está destravada do lado da API desde as 16:54; até lá, a divergência de tela é só por ausência de card, nunca por valor errado exibido.
- Próximo: quando o Frontend re-adicionar os cards, reconciliar tela x Q-CANON-1/3 na mesma janela (meta zero); acompanhar a decisão do CEO sobre source/is_test e aplicar `NOT is_test` às Q-CANON se aprovado.


## [2026-12-24 16:54] Dados/Analytics - Ciclo 2: reconciliação P0-3 pós-entrega do Backend = divergência zero (SQL/API)
- Feito: após o Backend entregar o P0-3 (16:54, durante o ciclo 1), reconciliei o SQL novo de `getReportSeries`/`getAdminSummary` x Q-CANON-1/Q-CANON-3 (§11) na mesma janela/banco e corrigi o estado em METRICS.md §11 (entregue; divergência pré-entrega registrada como histórica). Conferi por código o CSV: `reportSeriesToCsv` emite o header canônico de 6 colunas na ordem data,receita_centavos,pedidos_pagos,ingressos_pagos,pedidos_retirados,ingressos_retirados.
- Evidência: cópia somente-leitura do `.local-db` via PGlite (node, 2026-12-24 16:54 SP): série 13 dias (2026-12-12+13d) x 6 colunas, diffs=0 célula a célula (totais Backend 431 pedidos pagos, 861 ingressos pagos, 375 pedidos retirados, 750 ingressos retirados, 2.716.000 centavos = canônico); resumo all 431/861/R$ 27.160,00, week 256/512/R$ 16.540,00, today 0/0 - todos EQUAL=true. Scripts temporários e cópia do banco removidos; nenhum servidor aberto (porta 3000 intacta).
- Arquivos: company/data/METRICS.md (§11 estado + §11.7 resultado), company/reports/dados.md.
- Bloqueio: nenhum na camada API/SQL. Painel via HTTP autenticado não exercitado nesta sessão (sessão admin do Frontend) e cards da UI (§3B) ainda pendentes do Frontend - divergência de tela só é exigível/reconciliável após essa entrega.
- Próximo: reconciliar a UI do painel quando o Frontend entregar os cards; acompanhar decisão do CEO sobre source/is_test (inbox) e, aprovado, atualizar Q-CANON-1/2/3 com filtro NOT is_test.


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