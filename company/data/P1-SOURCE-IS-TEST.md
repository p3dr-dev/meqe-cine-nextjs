# Item P1 próprio - source/is_test no pedido (especificação de Dados para detalhamento do Produto)

Dono da especificação: Head de Dados/Analytics (dados) · Status: ESPECIFICADO e FECHADO por Dados em 2026-12-24 (pronto para detalhamento do Produto; nenhuma pendência de Dados)

## Conferência de implementação (Backend, verificada por Dados em 2026-12-27)

- Migration 0012 confere com o contrato da seção 2 (source com os 6 valores e default unknown, is_test BOOLEAN NOT NULL DEFAULT FALSE, aditiva, sem índice). Backfill verificado em cópia: 1.989 linhas legadas viram unknown/false, nenhuma apagada (CA-1/CA-9 na parte de dados).
- Preenchimento server-side: createReservation deriva via deriveOrderSource(process.env) (web por padrão; e2e/seed sempre teste; MEQE_IS_TEST=1 força teste; valor de env inválido volta para web) e grava source/is_test no INSERT - payload do cliente não influencia (CA-2/CA-3 por construção). box_office/import dependem do env do processo que cria o pedido (terminal de bilheteria/carga), como desenhado.
- Filtro padrão dos KPIs: getAdminSummary/getReportSeries/getDailyReport recebem includeTest (default false via options ?? false) e as rotas de relatório/resumo chamam sem o parâmetro - excluem is_test por padrão (CA-4/CA-5 no mecanismo; CSV do relatório mantém as 6 colunas).
- Pendências nomeadas (não são divergência desta especificação): (a) filtro segmentado da Bilheteria + colunas source/is_test no CSV de pedidos (B3 do P1-9/CA-6 - a confirmar quando o Backend formalizar a fatia); (b) a harness da QA precisa setar MEQE_ORDER_SOURCE=e2e (ou MEQE_IS_TEST=1) no ambiente isolado para os pedidos de e2e nascerem marcados - sem isso nascem web/false por desenho do env; (c) bases existentes só ganham a coluna ao aplicar a 0012 no boot/migrate (a cópia da fase A da QA, de 08:36, ainda não a tinha - 0012 é de 08:48).
- Denominador do funil reconciliado: reconcile-funnel.mjs agora exclui pedidos is_test quando a coluna existe (contagem separada FUNNEL_PEDIDOS_TESTE_EXCLUIDOS) e avisa a assimetria quando não existe - testado nos dois caminhos em 2026-12-27. Q-CANON-1/2/3 seguem sem o filtro até as bases aplicarem a 0012: sobre dados legados (backfill false) as contagens são idênticas, sem efeito nos universos já reconciliados (431/861, 375/750). · Decisão: CEO no BOARD (2026-12-24 19:55Z) - item P1 separado, fora do P0-3 (fechado) e do P0-1. Dados especifica (este documento); Produto detalha (spec em company/product/specs/); Backend implementa; QA cobre regressão.

## 1. Problema

Sem marcador de origem/teste em cinema_orders (migrations 0001-0009), toda métrica local é contaminada por pedidos e2e/seed/demo (METRICS.md §7.3/§10): o e2e compartilha o banco de desenvolvimento e não há como separar teste de operação real nas consultas. O ritual semanal (WEEKLY-REVIEW) e o fechamento do Financeiro dependem dessa separação.

## 2. Contrato de dados (proposta ao Backend)

- Colunas novas em cinema_orders (migration aditiva): source TEXT NOT NULL DEFAULT 'unknown' com CHECK (source IN ('web','box_office','e2e','seed','import','unknown')); is_test BOOLEAN NOT NULL DEFAULT FALSE.
- Índice parcial só se o volume justificar (hoje não - METRICS R11): candidato (created_at) WHERE is_test.
- Preenchimento sempre server-side, decidido pelo servidor (nunca pelo payload do cliente; campo enviado pelo cliente é ignorado - origem forjável não entra):
  web = fluxo público de reserva (createReservation) => is_test=false
  box_office = venda de bilheteria pela equipe => is_test=false
  e2e = scripts de teste automatizado => is_test=true
  seed = massa sintética/demo => is_test=true
  import = carga externa; is_test conforme o lote (lote real de negócio = false; lote de ensaio = true), decidido por quem opera a carga, registrado no fechamento da carga
  unknown = legado sem origem conhecida (default do backfill)
- Ambiente: default seguro lido só no servidor via env (ex. MEQE_ORDER_SOURCE/MEQE_IS_TEST) para bancos locais/QA nascerem marcados sem depender da disciplina de cada script.
- Backfill: pedidos existentes recebem source='unknown', is_test=false. Não inventar origem retroativa; o .local-db atual permanece declarado sintético/demo nas notas até uma carga real existir.

## 3. Impacto nas métricas (Dados)

- Q-CANON-1/2/3 (METRICS §11), getAdminSummary/getReportSeries/getDailyReport e o fechamento semanal passam a excluir is_test=true POR PADRÃO (AND NOT is_test), com a exclusão declarada no rodapé de cada relatório.
- A reconciliação do funil (§FUNNEL-RECONCILIATION) ganha versão segmentada por source quando a coluna existir; até lá, canais sem evento entram como causa documentada de diff (diagnóstico item 6).
- Auditoria: painel/CSV de pedidos pode expor source/is_test sob filtro explícito do operador (teste só sob demanda) - detalhamento de UX é do Produto (§5).

## 4. Critérios de aceite

1. Pedido criado pelo fluxo público nasce source='web', is_test=false; pedido de e2e/seed nasce com seu source e is_test=true.
2. KPIs e Q-CANON reconciliam com divergência zero contra SQL filtrado por NOT is_test (mesmo protocolo do reconcile-p03.mjs).
3. Cliente não consegue alterar origem/teste via payload (teste negativo da QA).
4. Backfill preserva linhas existentes (unknown/false) e nenhuma linha é apagada ou reclassificada silenciosamente.
5. Testes do Backend cobrem web/e2e/import e o filtro padrão dos relatórios.

## 5. O que falta detalhar (Produto, próximo ciclo)

- Nomes exibidos no painel admin e textos de ajuda (o que é is_test, por que o padrão exclui).
- Comportamento do filtro no painel/CSV de pedidos e no relatório (padrão, opções, exportação).
- Casos de borda de produto: pedido importado real vs ensaio; reclassificação manual (quem pode, com auditoria) - se existir.
- Copy de suporte/FAQ se afetada. Sugestão de spec: company/product/specs/P1-source-is-test.md (a criar pelo Produto).

## 6. Não-objetivos

- Não reabrir o P0-3 (fechado, divergência zero) nem travar o P0-1: este item é P1 próprio e independente.
- Não criar warehouse, captura retroativa de origem ou identidade nova de cliente.
- Não confundir com a coluna is_test de cinema_growth_events (migration 0010, server-side, RF-7): aquela marca eventos de teste; este item P1 marca pedidos em cinema_orders (spec P0-1 §10). São colunas distintas em tabelas distintas.

## 7. Dependências

Dados (esta especificação, feita) -> Produto detalha -> Backend implementa (migration + preenchimento + filtro) -> QA regressão -> Dados atualiza Q-CANON/script e o ritual semanal. Nenhuma fatia começa sem a anterior aprovada pelo CEO.
