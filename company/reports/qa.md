# Relatório - QA

## [2026-12-25 8:36] QA - JANELA 3102 INVERTIDA anunciada (etapas primeiro, hold 30min pos-steps depois); lint restaurado
- Feito: sequencia invertida por decisao do CEO (hold-antes morreu 2x nos restarts sem gerar coorte): scripts/qa-baseline.mjs agora roda e2e->ui->responsive PRIMEIRO e so entao segura a janela (QA_HOLD_MS pos-steps, log JANELA ABERTA/FECHADA com timestamp ISO). Plano desta rodada em 2 fases: (A) etapas em foreground com QA_KEEP_DB=1 gerando compras/eventos no .local-db-qa-e2e; (B) janela pos-steps em background reabrindo o MESMO banco por 30min p/ UX (capturas)/Growth (FE-07/Nivel A)/Dados (RF-6) se acoplarem, fechando com limpeza. BUG-04 entra em execucao real na fase A; BUG-03 ja instrumentado com waitForResponse.
- Evidencia: lint exit 0 apos o Frontend corrigir components/ConflictRecovery.tsx:12 (BUG-FE-LINT encerrado por verificacao em disco — linha limpa); node --check do runner OK; portas 3102/54331/3000 livres antes da rodada.
- Arquivos: scripts/qa-baseline.mjs (hold pos-steps + QA_KEEP_DB), company/reports/qa.md.
- Bloqueio: nenhum.
- Proximo: entrada de resultados da fase A (exits reais) e, ao fim do hold da fase B, JANELA FECHADA + portas livres; BUG-QA-02 (seed) segue backlog nomeado.

## [2026-12-24 19:23] QA - JANELA 3102 REABERTA (anunciada antes das etapas; hold 30min) + BUG-QA-03 instrumentado; BUG-FE-LINT registrado
- Feito: o job da janela anterior morreu no restart do harness (hold nao concluido, sem JANELA FECHADA daquela rodada). REABERTA esta rodada com anuncio previo: baseline em background QA_HOLD_MS=1800000 (3102/.local-db-qa-e2e:54331; loga JANELA ABERTA com timestamp ISO) — segura 30min p/ UX (capturas)/Growth (FE-07/Nivel A)/Dados (RF-6) sondarem, roda e2e->ui->responsive (BUG-QA-04 em execucao real) e fecha com limpeza + guard de dev/ (so com 3000 livre). BUG-QA-03: sleep(700) dos filtros de contas trocado por waitForResponse('/api/admin/contas', 5s) em 4 pontos do ui-check + catch com slice(0,800)+url p/ diagnosticar o locator restante. Fatia 2 (fake dev): NAO localizada em disco nesta rodada (app/api sem rota fake; pedidos/booking sem match) — checks HTTP adiados ate o Backend expor a caixa fake (nomeado).
- Evidencia: node --check scripts/ui-check.mjs OK; lint exit 1 SO por components/ConflictRecovery.tsx:12:52 (caracteres espurios 'го' em Array<{...}> — arquivo do Frontend em edicao alheia; registrado como BUG-FE-LINT, nao editado por mim).
- Arquivos: scripts/ui-check.mjs, company/reports/qa.md.
- Bloqueio: lint vermelho alheio (Frontend); Fatia 2 depende da caixa fake do Backend.
- Proximo: entrada de fechamento com JANELA FECHADA + exits do rerun + portas livres; BUG-QA-02 seed segue backlog nomeado.

## [2026-12-24 19:13] QA - Suite pos-R1 VERDE (88/88 exit 0); janela 3102 segue aberta (hold 30min) p/ UX/Growth/Dados
- Feito: rodei a suite unitaria DEPOIS que o fix R1 do Backend (null-proto) aterrissou: exit 0, 88/88 pass em 8,4s — o exit 1 transitorio do spot-check do CEO (deepStrictEqual em referrer_group) NAO reproduz; nenhum BUG-QA novo aberto por este item. Janela estendida continua aberta em background (3102, hold de 30min desde ~19:13, anunciada na entrada 19:12); fechamento com exits do rerun e2e/ui/responsive sai na proxima entrada.
- Evidencia: npm.cmd test exit 0 — 'ℹ tests 88 / pass 88 / fail 0'; teste do enum referrer_group ✔ no log.
- Arquivos: company/reports/qa.md (somente registro; nenhum codigo tocado nesta sub-rodada).
- Bloqueio: nenhum.
- Proximo: fechar a janela com os exits do rerun (BUG-QA-04); BUG-QA-03 = esperar ESTADO nao tempo fixo (trocar sleep(700) por waitForResponse) na instrumentacao; BUG-QA-02 seed do e2e.

## [2026-12-24 19:12] QA - BUG-QA-05 (tsc .next-pglite/dev) diagnosticado+corrigido; JANELA ESTENDIDA 3102 anunciada (abre nesta rodada, 30min)
- Feito: causa do tsc exit 2 'validator.ts not found' (spot-check CEO): o include do tsconfig casa QUATRO árvores de tipos gerados (prod+dev em .next e .next-pglite); durante regeneração por build/dev efêmero, routes.d.ts/validator.ts somem por instantes e o tsc casa arquivo stale/ausente (dev/types regerado 19:12 recriou validator.ts; prod types nem tinha /ajuda — árvores dessincronizadas). Fix: exclude de ".next-pglite/dev" e ".next/dev" no tsconfig + limpeza guardada no finally do qa-baseline (remove dev/ só se a 3000 estiver livre). Janela estendida ANUNCIADA ANTES de rodar: baseline em background com QA_HOLD_MS=1800000 (30min) — 3102/.local-db-qa-e2e:54331 sobe, loga JANELA ABERTA com timestamp ISO, segura p/ UX (capturas), Growth (reauditoria FE-02) e Dados (RF-6) se acoplarem, roda e2e→ui→responsive (rerun do BUG-QA-04 já corrigido) e fecha com limpeza; fechamento+resultados na próxima entrada.
- Evidência: npx tsc --noEmit exit 0 DUAS rodadas pós-fix COM .next-pglite/dev presente; lint + node --check exit 0; portas 300x/310x livres às 19:12 (3000 intocada).
- Arquivos: tsconfig.json (exclude), scripts/qa-baseline.mjs (limpeza guardada), company/reports/qa.md.
- Bloqueio: limpeza física de .next-pglite/dev é regerada por processos efêmeros alheios (recriada 19:12 sem porta escutando na checagem) — mitigado pelo exclude; runner só limpa com a 3000 livre. BUG-QA-03 segue backlog nomeado (timeout ui; próxima hipótese: seletor posterior ao login — instrumentar na janela).
- Próximo: ao fim da janela estendida, publicar fechamento com exits do rerun (e2e/ui pós-BUG-QA-04) e atacar seed do BUG-QA-02.

## [2026-12-24 19:10] QA - Ciclo 2: BUG-QA-04 corrigido em disco, QA_STEPS, CA-7 fechado com ressalva, BUG-QA-03 diagnosticado; janela estendida 3102 registrada
- Feito: (1) BUG-QA-04: header legado de 4 colunas atualizado ao canônico de 6 em scripts/e2e.mjs:864 e scripts/ui-check.mjs:307,323 (lint exit 0; reexecução de runtime na próxima baseline). (2) QA_STEPS no qa-baseline permite isolar etapas — usado: ui-only em servidor fresco. (3) CA-7 verificado contra a spec: definição visível e fiel em components/AdminDashboard.tsx:787 ('Pedido = compra de 1 a 10 assentos; ingresso = cada assento; retirado = check-in do pedido inteiro') = núcleo PASS; link p/ company/data/METRICS.md ausente = BUG-FE-CA7 ao Frontend (despachado pelo CEO). (4) Janela interativa estendida (Opção 1 UX, tick CEO 4): registrada — na PRÓXIMA baseline abro 3102 com QA_HOLD_MS de 30–45 min ANTES das etapas (log JANELA ABERTA/FECHADA com timestamp), propósito capturas/runbook da UX; encerro e limpo ao fim como sempre. UX/Growth/Dados: acoplarem-se à janela da próxima rodada (sondar 3102; abertura será anunciada na entrada dessa rodada).
- Evidência: STATE-check em disco pós-restart (assert 6col em e2e.mjs:864 ✓, QA_STEPS em qa-baseline.mjs:96 ✓, portas 3102/54331/3000 livres, sem resíduos); ui-only fresco exit 1, 40/45 em 67,2s — login OK (hipótese rate-limit/pós-e2e do BUG-QA-03 REFUTADA; loginAccount sem rate-limit), strict locator segue resolvido; node --check (3 scripts) + lint exit 0 após os fixes.
- Arquivos: scripts/e2e.mjs, scripts/ui-check.mjs, scripts/qa-baseline.mjs (QA_STEPS + QA_HOLD_MS), company/reports/qa.md.
- Bloqueio: nenhum. Janela 3102 FECHADA agora; abre estendida só na próxima baseline.
- Próximo: baseline com janela estendida 3102 (30–45 min p/ UX) reexecutando e2e/ui com os asserts novos; instrumentar o locator do BUG-QA-03 (seletor+URL no catch) e atacar o BUG-QA-02 (seed do e2e).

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
| BUG-QA-04 | Média | CORRIGIDO EM DISCO (reexecução na janela estendida) | asserts legados 4 colunas em e2e.mjs:864 e ui-check.mjs:307,323 → header canônico 6 colunas; lint exit 0. No ui-only fresco os 2 checks de CSV falharam só pelo header (contagens de linhas 8/2 corretas) | QA: confirmar verde na próxima baseline |
| BUG-QA-03 | Média | BACKLOG NOMEADO c/ diagnóstico (ciclo 3) | ui-only fresco (QA_STEPS=ui, 67,2s): 40/45, login OK — hipótese rate-limit/pós-e2e REFUTADA (loginAccount sem rate-limit; cascata 401 sumiu). Restam: locator.waitFor 15s em fluxo posterior sem seletor no log + Filtro Clientes linhas=0 e Ordenação nome (prováveis corrida sleep(700)/dataset fresco) | QA ciclo 3: instrumentar catch (seletor+URL), sleep(700)→waitForResponse; reexecutar na janela estendida |
| BUG-FE-CA7 | Baixa | Aberto — ao Frontend (despachado pelo CEO) | CA-7 núcleo PASS (AdminDashboard.tsx:787 definição fiel e visível); falta o link p/ company/data/METRICS.md exigido pela spec P0-3 §3/CA-7 (grep sem 'METRICS' no componente) | Frontend: acrescentar link na ajuda do relatório |
| BUG-FE-LINT | Alta | Aberto — ao Frontend | lint exit 1: components/ConflictRecovery.tsx:12:52 'Expected , or > but found Identifier' — caracteres espúrios 'го' dentro de Array<{ seat... }> (visto em disco 19:22, arquivo em edição alheia) | Frontend: corrigir a linha; QA reverifica lint na janela |
| QAW-01 | Baixa | ENCERRADO | CTO: warning qa-report-check.mjs:158 no-constant-binary-expression; expressão limpa aplicada e lint final exit 0 com saída limpa | — |
| TSC-FE-01 | Alta | RESOLVIDO pelo dono | tsc exit 2 transitório do Frontend já resolvido e re-verificado: QA tsc exit 0 (3 rodadas, última 4,1s) + CTO 16:53 suite leve verde | — |
| BUG-QA-05 | Média | DIAGNOSTICADO + CORRIGIDO | Causa: tsconfig include casava 4 árvores geradas (prod+dev × .next/.next-pglite); regeneração efêmera deixa validator.ts ausente/stale (spot-check CEO). Fix: exclude '.next-pglite/dev'+'.next/dev' no tsconfig (autorizado no tick) + limpeza guardada no qa-baseline (só com 3000 livre). Prova: tsc exit 0 2× pós-fix com a árvore dev presente; lint 0. Ressalva: árvore dev é regerada por processos alheios (19:12) — exclude é a mitigação durável | QA/CTO cientes via relatório |
