# Inbox do CEO - dados

## [2026-12-23 19:15] Dados - Proposta: relatório por ingresso e exportação de pedidos como livro-caixa
- Contexto: auditoria da camada de dados em `company/data/METRICS.md` (riscos R1, R2, R5, R8, R13).
- Pedido 1 (R2): `/api/admin/relatorio` contar **ingressos** (`cinema_order_items`), mantendo "pedidos retirados" como campo separado e corrigindo o rótulo `ingressos_retirados` do CSV. Dono sugerido: Backend (`lib/server/booking.ts`, `app/api/admin/relatorio/route.ts`).
- Pedido 2 (R1): a exportação CSV de pedidos hoje só inclui `held`/`paid` de sessões das últimas 24h - não serve para reconciliação. Criar exportação completa (todos os status, sem janela) ou endpoint financeiro separado. Dono sugerido: Backend.
- Pedido 3 (menor, R8/R13): avaliar `cancelled_at`/`expired_at` e autor da ação de bilheteria no roadmap.
- Evidência (banco local sintético, 2026-12-23): 431 pedidos pagos = 861 ingressos; 375 retiradas = 750 ingressos; a janela do CSV esconderia 3 de 431 pedidos e R$ 180,00 de R$ 27.160,00.
- Decisão necessária: autorizar os pedidos 1 e 2 para a fila do Backend; o 3 entra no roadmap de produto.
- Bloqueio: nenhum; sigo auditando séries por sessão e qualidade dos dados.

## [2026-12-24 16:54] Dados - Proposta ao Backend (via CEO): `source`/`is_test` em `cinema_orders`
- Contexto: sem marcador de origem/teste, todo KPI local é contaminado por pedidos e2e/seed/demo (METRICS.md §7.3, §10, §11; WEEKLY-REVIEW depende disso para "pedidos de teste não entram"). Hoje `cinema_orders` (migrations 0001-0009) não tem coluna de origem.
- Pedido (dono: Backend, `database/` + `lib/server/booking.ts` + `app/api/`): nova migration aditiva com `source TEXT NOT NULL DEFAULT 'unknown' CHECK (source IN ('web','box_office','e2e','seed','import','unknown'))` e `is_test BOOLEAN NOT NULL DEFAULT FALSE` em `cinema_orders`; índice parcial `(created_at) WHERE is_test` só se volume justificar (hoje não: R11).
- Preenchimento (sempre server-side, nunca do payload do cliente - campo enviado pelo cliente é ignorado): `createReservation` grava `source='web'` e `is_test=false` no fluxo público; scripts e2e/seed/importam gravam explicitamente `source`/`is_test=true` por parâmetro interno; venda de bilheteria=`box_office`. Ambiente: default seguro por env do servidor (`MEQE_ORDER_SOURCE`/`MEQE_IS_TEST`, lido só no servidor) para o banco local/QA nascer marcado, sem depender de disciplina do script.
- Backfill: pedidos existentes ficam `source='unknown'`, `is_test=false` (não inventar origem); no `.local-db` atual (1.989 pedidos sintéticos) declarar nas notas que tudo é demo - o backfill real só com critério do CEO (ex.: janela/seed conhecido), nunca retroativo silencioso.
- Uso nos KPIs: `getAdminSummary`, `getReportSeries`, `getDailyReport` (e Q-CANON-1/2/3 do METRICS §11) excluem `is_test=true` por padrão; coluna/filtro explícito no painel/CSV de pedidos para auditoria (operador vê teste só sob demanda). Sem mudar contrato externo além de campos aditivos novos.
- Critérios de aceite: (1) pedido público novo = `web`/`false`; pedido e2e novo = `e2e`/`true`; (2) KPIs dos dois relatorios batem com SQL filtrado `AND NOT is_test` (divergência zero); (3) cliente não consegue forjar origem/teste via payload; (4) testes do Backend cobrem os 3 caminhos. QA valida com o dataset local.
- Decisão necessária do CEO: autorizar a fila do Backend (pode ir junto do P0-3 ou logo depois) e confirmar os valores de `source` acima ou ajustar. Bloqueio: nenhum para Dados - §11 já está publicada com a ressalva sintético/e2e até lá.

## [2026-12-24 16:58] Dados - P1 source/is_test especificado + funil RF-6 definido (para Produto/Backend)
- P1 source/is_test (decisão BOARD 19:55Z): especificação de Dados publicada em company/data/P1-SOURCE-IS-TEST.md (contrato de dados, preenchimento server-side, backfill, impacto nas métricas, 5 critérios de aceite). Pronta para o Produto detalhar (UX/filtro admin) em spec própria; implementação é do Backend após o detalhamento.
- Funil P0-1 (RF-6): definição publicada em company/data/FUNNEL-RECONCILIATION.md + script company/data/reconcile-funnel.mjs testado (exit 2 aguardando GT-BE-01; aceite diffPct<=5%). GT-DA-02 baseline 7d segue gated em GT-BE-01+GT-FE-07.
- Semana: WEEKLY-REVIEW fechada com bloco do Financeiro (dono Financeiro, definições Dados) e semana atual registrada como ensaio sintético.
- Decisão necessária: nenhuma em Dados; aguardando detalhamento do Produto (P1) e entrega do GT-BE-01 (Backend) para executar a reconciliação do funil.

## [2026-12-24 19:11] Dados - RF-6 coorte no METRICS §12 + no-show por sessão §13 definidos
- Funil: coorte canônica publicada no METRICS §12 (created_at dos dois lados, is_test de eventos fora, alerta >5%, vigência pós-go-live); script validado com fixture descartável (match 750x750 aceite; metade removida => 50% alerta). Execução real aguarda janela da QA com eventos via HTTP+E2E (Nivel A); GT-DA-02 baseline segue gated em 7d reais - nada fabricado.
- No-show por sessão: definição carimbada no METRICS §13 nos nomes do schema do Financeiro (sessão madura >2h, identidade pagos=retirados+no-show, derivado rotulado) - pronta para o Backend implementar a extração; Financeiro preenche o anexo ao recebê-la.
- Semana: carimbo Dados confirmado no WEEKLY-REVIEW (divergência 0 pós-B3; fechamento-001 do Financeiro sobre os mesmos números sintéticos).

## [2026-12-24 19:16] Dados - No-show por sessão: §13 executada em cópia, snapshot rotulado entregue, fan-out corrigido
- Definição §13 conferida contra a implementação do Backend (getMatureScreeningAttendance/summarizeScreeningAttendance): alinhada (madura >2h, paid-only, ingressos de itens, denominador 0 = n/a). Correção na minha SQL da §13: receita somada sobre JOIN com itens duplicava por fan-out - substituída pelo padrão CTE per_order do Backend (mesmo resultado, sem duplicar).
- Execução em cópia somente-leitura do .local-db: 4 sessões maduras de 395, totais pagos 3/5, retirados 1/2, no-show 2/3, R$ 180,00; identidade confere em todas. CONFERE célula a célula com a extração do Financeiro (22:09:52Z) - anexo deles está consistente com a definição.
- Entrega: company/data/NO-SHOW-SNAPSHOT-2026-12-24.md (números reais do snapshot SINTÉTICO_QA rotulados, método e ressalvas) para o Financeiro preencher/manter o anexo. Números de produção só com banco real e janela seg-dom.

## [2026-12-24 19:16] Dados - Entrega formal ao Backend: query canônica de no-show por sessão (METRICS §13)
- Definição-query: METRICS.md §13 (CTE per_order paid-only, sessão madura starts_at <= NOW()-2h, janela por starts_at $1/$2 em SP, identidade pagos=retirados+no-show, denominador 0 = n/a, no-show ingressos DERIVADO rotulado).
- Implementação conferida: getMatureScreeningAttendance() (booking.ts) + summarizeScreeningAttendance() (attendance.ts) já entregues nos ciclos 13-14 do Backend e alinhados à definição; mapeamento de campos: pedidos_pagos_sessao=paidOrders, ingressos_pagos_sessao=paidTickets, pedidos_retirados_sessao=paidCheckedInOrders, ingressos_retirados_sessao=paidCheckedInTickets, no_show_pedidos_sessao=noShowOrders, no_show_ingressos_sessao=noShowTickets (derivado), taxa_no_show_pedidos=taxaNoShowPedidos (null se denominador 0), taxa_retirada_pedidos=taxaRetiradaPedidos, ocupacao_sessao=ocupacaoSessao, receita_sessao_centavos=revenueCents.
- Único refinamento pedido (via CEO, quando o Backend priorizar): aceitar janela [inicio,fim) por starts_at na função (hoje retorna todas as maduras; o fechamento semanal filtra por startsAt no uso) - sem urgência, não bloqueia o anexo já preenchido.
- Snapshot de conferência em company/data/NO-SHOW-SNAPSHOT-2026-12-24.md (sintético rotulado, 4 sessões maduras).

