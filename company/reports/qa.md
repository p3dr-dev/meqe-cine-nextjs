# Relatório - QA

## [2026-12-24 17:01] QA - Ciclo 1 FINAL: baseline isolada completa; P0-3 API/CSV/resumo VERIFICADO (CA-6 6/6); janela 3102 FECHADA
- Feito: baseline completa em ambiente isolado próprio (nunca porta 3000): criei scripts/qa-baseline.mjs (3102/.local-db-qa-e2e:54331, encerra e limpa); parametrizei responsive-check (E2E_BASE_URL) e offline-check (OFFLINE_DB_DIR/PORT); atualizei qa-report-check.mjs ao canônico P0-3 e o locator do ui-check (.first()); executei offline isolado, regressão CA-6 e reruns finais. Janela 3102: FECHADA às 17:02 (órfão meu na 54332 encerrado; 3000 intocada e não escutando nas checagens). UX/Growth: a janela abre sob demanda só durante node scripts/qa-baseline.mjs (~135s, 3102/54331) e fecha ao fim — sondar a porta antes de capturar.
- Evidência: tabela final abaixo + vereditos CA-1..CA-8 + seção GT-BE-01.
- Arquivos: scripts/qa-baseline.mjs (novo), scripts/qa-report-check.mjs, scripts/ui-check.mjs, scripts/responsive-check.mjs, scripts/offline-check.mjs, company/reports/qa.md.
- Bloqueio: nenhum de ambiente. e2e/ui vermelhos por causas nomeadas no bug board (não são regressão P0-3).
- Próximo: ciclo 2 = backlog nomeado BUG-QA-02/04 (seed/asserções do e2e) + diagnóstico BUG-QA-03 (timeout ui) + confirmar CA-7 ajuda no painel com Frontend/UX.

### Tabela FINAL da baseline (comando / exit / duração)
| Etapa | Comando | Exit | Duração | Evidência |
|---|---|---|---|---|
| lint | npm.cmd run lint | 0 | 1,1s | oxlint limpo, sem warning (rerun final) |
| unit | npm.cmd test | 0 | 5,4s | 81/81 pass (inclui tests/backend-*.test.ts novos) |
| tsc | npx.cmd tsc --noEmit | 0 | 4,1s | sem saída (3ª rodada verde) |
| build | npm.cmd run build:local | 0 | n/d* | Next 16.5.1 compiled; BUILD_ID b2D5zi8aAfyxQRVQNxs6B |
| e2e | node scripts/qa-baseline.mjs (3102/54331) | 1 | baseline 132,7s | 215/227, 12 FAIL nomeados no bug board |
| ui | idem (após fix locator) | 1 | idem | 1/3, 2 FAIL: timeout waitForURL 15s + cascata exclusão 401 |
| responsive | idem | 0 | idem | nenhuma página com overflow 360/768/1280 |
| offline | OFFLINE_PORT=3104 OFFLINE_DB_PORT=54333 OFFLINE_DB_DIR=.local-db-qa-offline node scripts/offline-check.mjs | 0 | n/d* | 4/4 PASS (SW ativo, cache offline, rede volta) |
| regressão P0-3 | node scripts/qa-report-check.mjs (3103/54332) | 0 | n/d* | 6/6 PASS — veredito CA-6 abaixo |

*n/d = rodada coletada antes do fechamento sem cronômetro registrado por etapa; exits/evidências reais, sem duração inventada.

### Vereditos P0-3 CA-1..CA-8 (regressão QA executada nesta baseline)
- CA-1 PASS: dia separa pagos — API paidOrders=2/paidTickets=4 e resumo all 4/6; UI usa paidTickets (AdminDashboard.tsx:49,784,795-796).
- CA-2 PASS: retirados por ingressos — checkedInTickets=4 com checkedInOrders=2 (pré-fix era 2); coerente com canônico Dados 375 pedidos = 750 ingressos.
- CA-3 PASS: CSV 6 colunas canônicas; linha 2027-01-10;16000;2;4;2;4 confere com a seed/SQL esperado.
- CA-4 PASS (escopo: grep + regressão): booking usa *_tickets_count de itens (booking.ts:294-325,378) e a UI rotula ingressos a partir de paidTickets/checkedInTickets; nenhum COUNT(orders) rotulado ingresso nas superfícies exercitadas.
- CA-5 PASS: mesma janela SP para pedidos e ingressos — fronteiras 00:00 e 23:59:59 do dia 10 incluídas; dia anterior/seguinte excluídos (relatório e CSV de pedidos).
- CA-6 PASS: qa-report-check 6/6 exit 0 em isolado 3103/54332 + tests/backend-p0-3.test.ts verde na suite 81/81.
- CA-7 PARCIAL: definição publicada em company/data/METRICS.md (PASS); ajuda/tooltip no painel NÃO localizada por grep em AdminDashboard.tsx — confirmar/entregar com Frontend (não bloqueia API/CSV).
- CA-8 PASS: dia 2027-01-11 com pedido único de 1 assento = paidOrders=1, paidTickets=1, checkedInOrders=1, checkedInTickets=1.

### Cobertura GT-BE-01 executada pela QA (via suite do Backend no ambiente QA)
- Execução: npm.cmd test exit 0, 81/81 — inclui tests/backend-growth-events.test.ts (11 testes GT-BE-01) sem servidor (puro/validador): evento válido reconstruído só com allowlist; PII conhecida descartada (RF-2); nome/corpo/props não-objeto descartam sem gravar; enums fechados; path-template sem UUID/query/admin; is_test derivado no servidor; sondas __proto__/constructor rejeitadas e props sem protótipo; CA-5 migration 0010 aplicada + retenção >90d na inserção.
- 204-always (POST /api/eventos): comportamento de rota do Backend (reports/backend.md ciclo 8, 16:58, desvio 204 ratificado pelo CEO); não exercitado via HTTP nesta rodada — fica para a próxima janela 3102 se o CEO quiser prova de runtime.

## Bug board - QA (final do ciclo 1, 2026-12-24)
| ID | Sev. | Status/decisão | Evidência | Dono/próximo |
|---|---|---|---|---|
| BUG-P0-3 | P0 | FECHADO (API/CSV/resumo); CA-7 ajuda parcial | CA-6 6/6 exit 0; vereditos acima; METRICS.md:332 divergência pós-entrega = 0 (431/861, 375/750) | Frontend confirma ajuda (CA-7) |
| BUG-QA-02 | Média | BACKLOG NOMEADO (decisão: não corrigido neste ciclo) | e2e 215/227 em banco novo: assume DB populado — pág. auditoria/contas (total=2), ordenação contas (2 nomes), CSV pedidos 1 linha, pág. pedidos (total=1), chips pagos=0, ordenação valor/sessão (1 linha), status reservas (1º=paid) | QA ciclo 2: seed de pré-requisitos no e2e ou asserções relativas; workaround = esperar os 12 FAIL em DB novo; proibido mascarar com DB da porta 3000 |
| BUG-QA-04 | Média | Aberto (novo, QA) | e2e 'Relatório CSV com uma linha por dia' espera formato legado 4 colunas; Backend entregou 6 (primeira=2026-12-24;0;0;0;0;0) | QA ciclo 2: atualizar assert do e2e ao CSV canônico |
| BUG-QA-03 | Média | Aberto (fix parcial aplicado) | ui rerun pós-locator: 1/3 — TimeoutError waitForURL 15s (erro mudou: strict violation sumiu) + cascata 'Conta de teste excluída' HTTP 401 | QA ciclo 2: diagnosticar com log de página/URL; hipótese: corrida de estado pós-e2e na mesma janela |
| QAW-01 | Baixa | ENCERRADO | CTO: warning qa-report-check.mjs:158 no-constant-binary-expression; expressão limpa aplicada e lint final exit 0 com saída limpa | — |
| TSC-FE-01 | Alta | RESOLVIDO pelo dono | tsc exit 2 transitório do Frontend já resolvido e re-verificado: QA tsc exit 0 (3 rodadas, última 4,1s) + CTO 16:53 suite leve verde | — |
| BUG-QA-05 | Baixa | Observação (não reproduzido) | Diagnóstico .next-pglite/dev (tsc exit 2 do spot-check do CEO): nas minhas rodadas sequenciais build→tsc sempre exit 0 com .next-pglite presente. Causa provável: tsc concorrente a build/dev escrevendo tipos na mesma distDir (.next-pglite com MEQE_LOCAL_PGLITE=1 vs tipos de .next) gera exit 2 transitório. Fix: sequenciar build:local→tsc e nunca os dois ao mesmo tempo; se repetir, rebuild limpo. Não comprovado — tratar como hipótese até reproduzir | QA/CTO observam no checkpoint |
