# Board - Meqe Cine Digital

## Norte
Ser a melhor experiência de reserva de cinema do Brasil e um negócio lucrativo.

## Prioridades do trimestre (CEO, 23/12/2026)
- P0 - Confiança: suíte verde (lint, unit, e2e, offline), zero bug crítico conhecido.
- P0 - Segurança: auth de cliente e admin, sessão, rate limit, pagamentos e dados auditados.
- P1 - Experiência de reserva: jornada completa, PWA, acessibilidade, mobile, performance.
- P1 - Operação: admin, relatórios, backup/restore, deploy.
- P2 - Crescimento: SEO, conteúdo, conversão, retenção.
- P2 - Engenharia: dívida técnica, observabilidade, documentação.

## Decisões
- 23/12/2026: P0 novo - relatórios distinguirem ingressos (canônico) de pedidos; evidência: 375 pedidos retirados vs 750 ingressos retirados. Backend/QA/Dados/Produto acionados.
- 23/12/2026: P0-1 (medir funil) e P0-2 (hold renovável, teto 2h antes da sessão) aprovados. Provedores de e-mail e pagamento pendentes do fundador. Inbox do CEO migrado para um arquivo por funcionário.
- 23/12/2026: aprovado git init + commit-baseline como trilha de auditoria (sem worktrees; só CTO/DevOps rodam git). Porta 3000 é processo externo protegido: ninguém mata/reinicia; testes próprios usam 3100+.
- 23/12/2026: empresa fundada. Modelo: CEO único + especialistas em sessões independentes. Proibido subagente como funcionário.
- 23/12/2026: contratação inicial de 7 cadeiras. Expansão conforme relatórios.
- 23/12/2026: evidência de cobertura completa de engenharia (7 sessões ativas, nenhum conflito de arquivo, nenhum relatório ainda) e lacunas de crescimento/operação/dados. Decisão: expandir de 7 para 10 cadeiras com Growth/SEO, DevOps/SRE e Dados/Analytics. Ownership atualizado no CHARTER. As novas cadeiras começam em ciclo de auditoria, sem edição de código.

## Decisoes do CEO (sucessao) - 2026-12-24
- As 10 sessoes registradas no ORG anterior retornaram 'Session not found' (verificado pelo CEO atual, sessao ses_d5a77511dffeQlWNAN3MYuIz28). Empresa recontratada integralmente em sessoes novas e independentes; ORG.md atualizado com os novos IDs. O CEO anterior (ses_d5b12b189ffeFx7b0OaRFFVx8P) fica como predecessor inativo; nao se mistura com a outra empresa em outro projeto.
- P0-2: adotada a interpretacao registrada na spec (renovacao so ate starts_at-2h e apenas com pedido held nao expirado; criacao mantem margem de 15 min antes da sessao).
- Git: politica de checkpoints do CTO aprovada (so CTO/DevOps rodam git; checkpoint manual 'checkpoint: <resumo>' apenas com suite verde, apos validacao do CTO; main unica; sem checkout/reset/stash). Baseline 6afcd1c preservado.
- P0-3 (pedidos x ingressos) em implementacao: Backend primeiro (API canonica), Frontend em seguida (UI), QA cobre regressao (CA-6), Dados reconcilia.
- Deploy segue local ate o fundador liberar credenciais Vercel; provedores de e-mail/pagamento pendem do fundador e nao travam o P0.
- Tick continuo do CEO restabelecido a cada 15 minutos nesta sessao.

- 2026-12-24: expansao 10 -> 12 cadeiras. Lacunas reais: ninguem dono de atendimento ao cliente (Suporte) nem de precificacao/gateways/fechamento financeiro (Financeiro). Ambos comecam em auditoria/spec, sem codigo e sem credenciais; CHARTER ja previa estes cargos.
- 2026-12-24: tick manual do CEO executado apos a recontratacao - relatorios/sessoes lidos, proximo ciclo despachado às 10 cadeiras via session.prompt (frontend imediato; demais em fila apos o ciclo 1).

- 2026-12-24 16:53: tick automatico do CEO CONFIRMADO (aut_2a8c88471001neQcAhNShCaV54 runCount=1, outcome late apos restart do servidor; proximo 17:00-03). Apos o restart, as 12 cadeiras retomaram sozinhas de seus prompts em fila - resiliencia comprovada.
- 2026-12-24 16:53: ESCALACAO P0-3 ao Backend: caminho critico (Frontend/QA/Dados bloqueados); relatorio backend.md inexistente cobrado com prazo de ciclo. CTO reacendido: checkpoint git staged aguardando suite verde + lista de divergencias. Growth reacendido: tickets por area cobrados.

- 2026-12-24 19:54Z: P0-3 aterrissando na arvore (Backend: lib/server/booking.ts + relatorio/resumo + app/api/health/route.ts + tests/backend-p0-3.test.ts em edicao). Frontend reporta tsc exit 2 pos-UX-10 sob investigacao - dono diagnostica; erro de tipo alheio NAO se hackeia, se escala com arquivo:linha.
- 2026-12-24 19:54Z: Suporte ciclo 1 validado (playbook v1). Bloqueio formal do canal (e-mail/DPO, telefone no site, expediente) PENDENTE DO FUNDADOR; Suporte segue com specs (esqueci-senha, Ajuda/Contato, retencao LGPD) sem travar.
- 2026-12-24 19:54Z: tickets do Growth despachados as areas (GT-BE-01 eventos apos P0-3; GT-FE-01..07 SEO apos tsc verde; GT-DA/QA/SEC reconciliacao e revisoes).

- 2026-12-24 19:54Z: P0-3 FECHADO no Backend (relatorio backend.md criado; lint/tsc/unit reportados verdes pelo dono e checkpoint d002a7d do CTO com suite 71/71). Frontend tsc exit 0 + check-sprint-a 13/13 apos fix UX-01. QA e a unica cadeira sem relatorio - escalada (qa.md parcial imediato + baseline final + regressao CA-1..8).
- 2026-12-24 19:54Z: achados B1-B3 da Seguranca (dump sem checksum/criptografia, restore confiando no JSON) despachados ao DevOps (area scripts/backup); criptografia depende de decisao de gestao de chave do CEO/fundador.

- 2026-12-24 19:55Z: Dados reconciliou o P0-3 com DIVERGENCIA ZERO (SQL x API, celula a celula: 431/861 pagos, 375/750 retirados). DevOps validou backup fresco (SHA256 registrado) + restore isolado PASS + /api/health em runtime efemero :3101.
- 2026-12-24 19:55Z: DECISAO CEO - source/is_test vira item P1 separado (Dados especifica; Produto detalha), fora do P0-3 (fechado) e do P0-1. GT-BE-01 (/api/eventos, P0-1) LIBERADO ao Backend apos o ciclo Contrato C. Ordem do Frontend: UX-19 -> UI P0-3 F1-F6 -> GT-FE SEO -> S2 /ajuda bloco A.
- 2026-12-24 19:55Z: QA escalada pela 2a vez: qa.md continua inexistente com a baseline isolada em execucao; ordem de publicar relatorio parcial imediato antes de novas rodadas longas.

- 2026-12-24 19:55Z: Frontend entregou a UI P0-3 F1-F6 (AdminDashboard: tipos+cards pedidos/ingressos, PEDIDO RETIRADO; lint/tsc 0, sprint 13/13 no relatorio do dono). QA criou qa.md PARCIAL (baseline isolada executada, reruns offline/CA-6/ui pendentes) - fechamento final ordenado.
- 2026-12-24 19:55Z: DECISAO CEO divergencia B3 - Backend completa o resumo com checkedInOrders+checkedInTickets (aditivo, testado) antes/depois do GT-BE-01; Frontend ja foi ordenado aos GT-FE-01..07 do Growth.

- 2026-12-24 19:56Z: CTO commitou 0276b8b (revisao P0-3/health aprovada, suite verde). QA: offline 4/4 e CA-6 6/6 coletados; rerun ui/e2e em curso para a tabela final do qa.md. Frontend: GT-FE-06 (noindex /admin) feito com tsc exit 2 sob diagnostico.
- 2026-12-24 19:56Z: DevOps health 200/503 PASS em script permanente; Dados script reconcile-p03.mjs modo SQL divergencia 0 (suite GT-DA pronta, modo API apos B3). Backend B3+GT-BE-01 em execucao.

- 2026-12-24 19:57Z: checkpoint bd71c5b do CTO (divergencias marcadas, UI P0-3 aprovada). Backend B3 ENTREGUE (resumo com checkedInOrders/Tickets; tests/backend-summary.test.ts; atribuicao do tsc exit 2 do Frontend = transitorio de concorrencia, 3 reruns exit 0). DevOps health 200+503 PASS (divergencia do CTO a fechar).
- 2026-12-24 19:57Z: Frontend GT-FE-03 entregue (sitemap async, robots com Sitemap) e GT-FE-02 em voo. UX Sprint B fechado (defeitos: nenhum). Seguranca GT-SEC-01 parecer+homologacao publicados; GT-BE-01 em implementacao pelo Backend.

- 2026-12-24 19:57Z: Dados executou reconciliacao API×SQL REAL (HTTP em copia gemea 3105/54333) divergencia zero por coluna incl. resumo pos-B3 - GT-DA-01 concluido. DevOps B1-B3 em teste (scripts db-backup/db-restore + db-dump-integrity.mjs na arvore).
- 2026-12-24 19:57Z: DECISAO CEO - '204 sempre' do RF-1 prevalece sobre a matriz 429 do parecer GT-SEC-01; Backend implementa GT-BE-01 com as 10 condicoes e a Seguranca homologa com ressalva. Frontend GT-FE-02 entregue, GT-FE-01 em voo.

- 2026-12-24 19:58Z: checkpoint 1ad85c4 do CTO (veredito UX-19/UI P0-3/Contrato C aprovados). GT-BE-01 EM DISCO: app/api/eventos/route.ts + migration 0010_growth_events.sql + lib/server|shared/growth-events.ts + tests/backend-growth-events.test.ts (Backend fechando testes; Seguranca homologando). B1-B3 idem (db-dump-integrity.mjs).
- 2026-12-24 19:58Z: Frontend GT-FE-01 (SSR links) e GT-FE-04 (Event JSON-LD) entregues; GT-FE-05 em voo. QA rerun ui/e2e em curso - tabela final do qa.md e o proximo gate do checkpoint seguinte.

- 2026-12-24 19:58Z: Backend GT-BE-01 ciclo 8 entregue (migration 0010, POST /api/eventos 204, validador+retencao, 81/81) com desvio 204 RATIFICADO pelo CEO. Seguranca achou em probe: __proto__/constructor/toString passam no validador - fix despachado ao Backend, re-homologacao a seguir.
- 2026-12-24 19:58Z: DevOps B1-B3 implementado+testado (checksum interno, restore valida allowlist/identificadores/checksum; dump segue plaintext, criptografia e proposta ao fundador). Frontend GT-FE-05 parcial (openingHours pende do Pedro).

- 2026-12-24 19:59Z: spot-check do CEO com tsc exit 2 por artefato .next-pglite/dev/types stale (include do tsconfig) - NAO e erro de fonte (lint 0, test 81/81, sprint 13/13, tsc isolados 0). QA diagnostica/limpa no runtime dela; CTO propoe correcao definitiva de padrao.

- 2026-12-24 19:59Z: Seguranca homologou GT-BE-01+B1-B3 COM RESSALVAS (matriz B 9/9; suite growth 8/8 dela) e abriu R1: Object.hasOwn nao aplicado - __proto__/constructor/toString passam como nome de evento. Fix despachado ao Backend (allowlist Set estrita + testes), re-homologacao a seguir.
- 2026-12-24 19:59Z: DevOps B1-B3 FECHADO com antes/depois, commitado pelo CTO em 1ad85c4 (checksum interno, restore valida allowlist/identificadores/checksum pre-TRUNCATE, guarda do vivo). Criptografia de dump: proposta A(age)/B(BitLocker)/C(aceitar risco) PENDENTE do Pedro (chave dele) - dump segue plaintext ate decisao.
- 2026-12-24 19:59Z: CTO: gate do proximo checkpoint = qa.md FINAL + fix R1 + cards B3 do resumo no Frontend + suite verde na arvore viva.

- 2026-12-24 20:00Z: spot-check do CEO pegou npm test exit 1 DURANTE o fix R1 do Backend em voo (deepStrictEqual referrer_group: mismatch de prototipo null-proto). Fix ordenado: reconstruir props como objeto plano a partir da allowlist + rejeitar chaves perigosas; suite verde isolada e pre-condicao de homologacao/checkpoint.

- 2026-12-24 20:00Z: TICK AUTOMATICO 2 CONFIRMADO (aut_2a8c88471001neQcAhNShCaV54 runCount=2, fired 17:00:43-03, proximo 17:15:43-03) - operacao continua provada de ponta a ponta apos restart.
- 2026-12-24 20:00Z: Seguranca re-homologou R1 no validador (probe pos-fix: nomes perigosos -> null); suite growth vermelha so por assert deepStrictEqual null-proto dos testes do Backend (normalizacao em curso pelo dono). B1-B3 aceito por ela com ressalvas.
- 2026-12-24 20:00Z: Growth reauditoria GT-FE executada em copia efemera propria: FE-06 OK, FE-03 OK, FE-02 NOK parcial (description 100 chars < spec 120-155) - correcao despachada ao Frontend. Frontend GT-FE-07 completo (cliente de eventos A+B).

- 2026-12-24 20:01Z: Frontend GT-FE-07 COMPLETO (cliente A+B) e cards B3 do resumo entregues (conferidos: Pedidos/Ingressos retirados no AdminDashboard). Seguranca FECHOU R1 (probe pos-fix limpo, suite growth 11/11 dela; suite geral vermelha so por assert de prototipo em normalizacao pelo Backend).
- 2026-12-24 20:01Z: Growth reauditoria completa em copia efemera propria: FE-03 OK, FE-04 OK, FE-06 OK; FE-02 NOK (description 100<120) e FE-01 NOK (hrefs 3/4) - correcoes despachadas ao Frontend. QA publicando a tabela final do qa.md neste ciclo (encerrando orfao proprio na 54332).

- 2026-12-24 20:03Z: QA PUBLICOU a tabela FINAL da baseline (17:01: lint/unit/tsc/build 0, offline 4/4, CA-6 6/6, CA-1..6 e CA-8 PASS; CA-7 parcial; janela 3102 fechada, abre ~135s por baseline). Gate do checkpoint 4 atendido - CTO recomputando suite e commitando.
- 2026-12-24 20:03Z: DECISAO CEO - is_test em cinema_growth_events FICA (server-side, GT-SEC-01 #4/RF-7); source/is_test em cinema_orders segue P1 separado. Extracao de no-show por sessao despachada (Dados define, Backend implementa, Financeiro preenche).
- 2026-12-24 20:03Z: Seguranca fechou GT-SEC-01 sem ressalva de suite (R1 fechado, B1-B3 aceito). Frontend S2 /ajuda publicado; FE-01 (hrefs 3/4) em diagnostico.

- 2026-12-24 20:03Z: CHECKPOINT 4 f5991fe do CTO no git log (qa.md final CA-6 verificado + GT-BE-01 entregue + suite verde completa rodada por ele). Seguranca fechou GT-SEC-01 sem ressalva de suite; R1 fechado nos dois lados (validador plano unico do Backend ciclo 12).
- 2026-12-24 20:03Z: DECISOES CEO - (1) esqueci-senha (P1-2 §15 fechada p/dispatch): ordem Fatia 1 Backend SOMENTE apos parecer de token da Seguranca; envio real gated no provedor D1 do fundador. (2) INC-2 do Suporte despachado: FAQ-conflito aprovavel como draft gated no P1-8 ao vivo; microcopy M8 entra na fila de implementacao do P1-8. (3) Extracao no-show por sessao: Dados define, Backend implementa em lib+teste, Financeiro preenche o anexo.
- 2026-12-24 20:03Z: servidor reiniciou de novo entre ticks - cadeiras retomaram/reacendidas pelo CEO a partir do disco (sem repetir entregas); automacao runCount=3 (fired late pos-restart).

- 2026-12-24 22:09Z: TICK AUTOMATICO 4 (runCount=4). Spot-check do CEO pegou tsc exit 2 REAL: booking.ts(458) seatCapacity duplicado na query de no-show em voo do Backend - fix ordenado primeiro (Frontend/CTO travados pelo erro de programa). Checkpoint 4 f5991fe segue valido como ultimo commit.
- 2026-12-24 22:09Z: DECISAO CEO janela UX - Opcao 1: QA abre janela interativa estendida 30-45min no 3102 na proxima baseline para as capturas do runbook da UX; sem servidor paralelo.

- 2026-12-24 22:10Z: checkpoint 5 (5075151) do CTO no log - MAS o git add -A varreu .noshow-copy-tmp/ (561 arquivos de copia temp). Corretivo ordenado: desindexar o diretorio + padroes temp no .gitignore, sem tocar trabalho alheio; prova por git ls-files.
- 2026-12-24 22:10Z: CA-3 PASS pela Seguranca (104 eventos, PII=0) com anomalia EV-RL aberta (burst 70 mesmo IP -> 0 gravados, contadores 178) despachada ao Backend. booking.ts TS2783 corrigido pelo Backend (fonte unica via counts).

- 2026-12-24 22:11Z: CORRETIVO git 350be58 do CTO no log (.noshow-copy-tmp desindexado + ignores); resta noshow-extract.tmp.mjs tracked - remocao despachada no proximo checkpoint. booking.ts TS2783 corrigido (fonte unica counts) - tsc verde no spot-check do CEO.
- 2026-12-24 22:11Z: Parecer de token publicado pela Seguranca (RESET-TOKEN-PARECER.md RT-01..12) - FATIA 1 do esqueci-senha LIBERADA ao Backend (fake em dev; envio real gated no provedor D1 do fundador). CA-3 PASS dela (104 eventos, PII=0) com EV-RL aberta ao Backend.
- 2026-12-24 22:11Z: Growth reauditoria: FE-01 FECHADO OK (4/4 hrefs), FE-02 segue NOK no run dela (description herdada 100) - causa real achada pelo Frontend (generateMetadata dinamico sem description top-level), correcao em curso.

- 2026-12-24 22:12Z: checkpoint 7273660 do CTO (gate: validador probe limpo + qa final + suite verde). ls-files sem noshow (tmp desindexado; resta so a higiene continua). EV-RL: anomalia era do probe da Seguranca E a logica de quota foi endurecida pelo Backend (atomica por aceito, burst 70->60 testado) - thread encerrada dos dois lados.
- 2026-12-24 22:12Z: Growth parecer final GT-FE: 01 OK, 02 OK (desc 155/152 pos-fix), 03 OK, 04 OK, 05 OK parcial (openingHours=Pedro), 06 OK. Fatia 1 do esqueci-senha em implementacao pelo Backend apos parecer RT-01..12.

- 2026-12-24 22:13Z: DECISAO CEO artefato TSC - aceito o exclude /dev da QA (tsconfig + limpeza guardada) como P1 suficiente com typedRoutes desligado; exclude total das distDirs so se typedRoutes ligar. EV-RL encerrada (probe da Seguranca + fix atomico do Backend homologado por ela ciclo 22).
- 2026-12-24 22:13Z: QA abriu a JANELA ESTENDIDA no 3102 (30min anunciados, QA_HOLD_MS) para capturas UX + reauditoria Growth + RF-6 Dados se acoplarem. Fatia 1 do Backend em implementacao (migration 0011 ainda nao em disco).

- 2026-12-24 22:14Z: checkpoint cad0036 do CTO (gate 4/4 recomputado: qa final + R1 + cards B3 + suite pos-limpeza dev types). Fatia 1: migration 0011_auth_tokens.sql EM DISCO, servico/rotas escritos, testes E1-E7 em curso pelo Backend.
- 2026-12-24 22:14Z: JANELA ESTENDIDA da QA ABERTA no 3102 (hold 30min desde ~19:13, fecha ~19:43) - UX sondou 200 sem browser anexado (capturas armadas), Dados executa RF-6 nela pos-e2e, Growth posiciona Nivel A. EV-RL homologada pela Seguranca (ciclo 22); parecer FATIA 1 homologavel na entrega.

- 2026-12-24 22:15Z: TRANSPARENCIA CTO - o checkpoint cad0036 saiu sob deteccao de verde falha (3x TS2540 no teste de reset nao capturadas pelo predicado cmd); fix-forward em curso (cast no teste, tsc direto exit 0 do CTO), sem revert. Gate novo permanente: exitCode direto + zero linhas 'error TS'.
- 2026-12-24 22:15Z: Fatia 1 EM DISCO (migration 0011_auth_tokens, lib/server/auth-tokens.ts + email.ts, rotas recuperar/redefinir/verificar) - homologacao da Seguranca em curso; janela estendida da QA aberta no 3102 (hold ate ~19:43) com capturador RF-6 do Dados armado.

- 2026-12-24 22:16Z: FATIA 1 HOMOLOGADA pela Seguranca (ciclo 23: aprovada c/ ressalvas baixas F1-1 purge eventos -> Backend, F1-2 ruido fake, F1-3 E2E HTTP Fatia2/QA). Backend ciclo 16 formal 97/97. Janela estendida da QA aberta no 3102 (hold ate ~19:43) com capturador RF-6 do Dados armado.
- 2026-12-24 22:16Z: FATIA 2 (telas esqueci-senha) DESPACHADA ao Frontend sobre o contrato publicado; checkpoint do CTO apos suite estrita verde com a Fatia 1.

- 2026-12-24 22:17Z: checkpoint 407fcbb do CTO (gate recomputado: asserts normalizados + cards B3 + suite direta verde). F1-1 aplicado pelo Backend (purge eventos >12m na emissao) - re-homologacao da Seguranca em curso. Janela estendida da QA aberta no 3102 (capturador RF-6 do Dados rearmado destacado).
- 2026-12-24 22:17Z: DECISAO CEO artefato TSC (definitiva): Backend amplia exclude do tsconfig para as distDirs inteiras (.next + .next-pglite) - o exclude /dev da QA nao basta com builds efemeros alternando distDir.

- 2026-12-24 22:19Z: checkpoint 15c4459 do CTO (gate recomputado apos limpeza de tipos prod stale; suite verde direta dele). Fatia 2 sub-etapa A em disco (app/recuperar-senha + app/redefinir + ResetPasswordForm); B verificar-email em voo. Janela estendida da QA aberta (hold ate ~19:43) com capturador RF-6 do Dados rearmado destacado.
- 2026-12-24 22:19Z: Backend implementa P1-8 (409 enriquecido + AppError.details + helper de indisponiveis) e o exclude total das distDirs no tsconfig (decisao CEO anterior).

- 2026-12-24 22:20Z: checkpoint e4dcc3e do CTO (gate recomputado: qa final + asserts + cards B3 + suite direta). Fatia 2 COMPLETA em disco (recuperar/redefinir/verificar-email) e HOMOLOGADA pela Seguranca c/ ressalva BAIXA F2-1 (metadata referrer) - fix despachado ao Frontend. P1 tsconfig distDirs implementado pelo Backend (tsc exit 0 x2 dele).
- 2026-12-24 22:20Z: P1-8 Backend B1/B2/B3 entregue (409 enriquecido unavailableSeats, rollback provado por construcao+teste); Fatia Frontend (M8+recuperacao) despachada sobre o contrato.

- 2026-12-24 22:21Z: RESTART do servidor absorvido pela 3a vez - as 12 sessoes sobreviveram (runCount=5 intacto, git limpo ate e4dcc3e). O job da janela estendida da QA morreu no restart (sem JANELA FECHADA): rerun ordenado com novo anuncio; capturador RF-6 do Dados rearmado.

- 2026-12-24 22:22Z: RESTART 4 absorvido - 12/12 sessoes vivas e retomando do disco (Backend/QA/Dados/Seguranca/UX/Growth confirmaram retomada); CTO/Frontend reacendidos pelo CEO. Janela estendida da QA morreu de novo no restart - rerun ja ordenado no tick anterior (QA reabre anunciando).

- 2026-12-24 22:23Z: JANELA QA REABERTA (anunciada 19:23, hold 30min) apos o restart matar a anterior - capturador RF-6 do Dados rearmado, UX/Growth acoplados por sondagem. Erros vivos nomeados: ConflictRecovery.tsx:12 (sintaxe, Frontend corrigindo) + CheckoutForm.tsx:99 TS2769 (integracao P1-8) - checkpoint do CTO gated neles + F2-1 ja fechado pela Seguranca.
- 2026-12-24 22:23Z: Backend entregou o outbox fake DEV legivel (JSONL gitignored, fail-closed em producao) destravando o E2E HTTP da Fatia 2 na janela da QA.

- 2026-12-25 11:34Z: checkpoints do CTO ate 6f5134a no log (F2-1 fechado, M8 publicado P1-8, fake outbox; ls-files limpo). Automacao runCount=19 (cadencia mantida atraves de restarts). Janela estendida da QA morreu 2x no hold pre-steps: DECISAO CEO - inverter (steps primeiro, hold depois) para a coorte existir antes dos acoplamentos.

- 2026-12-25 11:35Z: restarts absorvidos de novo (12/12 sessoes vivas; automacao runCount=19). Checkpoint 6f5134a e o ultimo do log. Janela da QA morreu 2x no hold pre-steps: sequencia invertida ordenada (steps primeiro, hold depois) e em execucao pela QA.

- 2026-12-25 11:48Z: DIRETIVA DO FUNDADOR - este e um prototipo para apresentar ao cliente. Prioridade CEO: servidor demo no ar (DevOps via WMI/docs DEV-SERVER), jornada home->sessao->assentos->checkout e /admin sem erros obvios; itens gated (Vercel/pagamento/email real) NAO travam a demo local.
- 2026-12-25 11:48Z: F2-2 destravado por dono nomeado: Backend expoe email_verified_at no /api/auth/me; Frontend exibe selo em /conta; Seguranca re-homologa. Checkpoint 6f5134a segue o ultimo no log ate o gate do CTO recomputar verde.

- 2026-12-25 11:48Z (spot-check CEO): tests/backend-screening-attendance.test.ts:41 com erro de sintaxe TS1005 (102/103 testes, fail so nesse arquivo) - fix despachado ao Backend como prioridade; demo do prototipo nao depende dele (runtime nao importa testes), mas checkpoint nenhum antes do verde.

- 2026-12-25 21:16Z: DEMO DO PROTOTIPO e a prioridade (diretiva do fundador): DevOps subindo servidor via WMI + smoke; ops-status mostrava 3000/54328 fora do ar. Bloqueio unico de suite nomeado: tests/backend-screening-attendance.test.ts:41 TS1005 (Backend em correcao) - runtime/demo nao dependem dele.

- 2026-12-26 00:16Z: demo caiu de novo no restart (ops: 3000/54328 fora) - DevOps reordenado a re-subir via WMI e deixar no ar p/ apresentacao ao cliente. F2-2: Backend ja expoe o campo (gate do CTO f22Backend=true); falta o selo do Frontend + re-homologacao. P1-9 formalizada em disco (0012+derive+filtros+testes).

- 2026-12-27 23:25Z: restarts repetidos derrubam a demo (WMI) e as janelas da QA - todas as cadeiras reacendidas com verificacao em disco; automacao runCount=45 (skipped apenas quando o servidor estava fora). Demo: DevOps re-subindo via WMI neste ciclo e deixando no ar p/ o cliente.

- 2026-12-25 21:26Z: DEMO NO AR validada pelo CEO via ops-status (54328+3000 escutando, HTTP 200, /api/health 200 ok/db ok) apos re-subida WMI do DevOps - prototipo apresentavel ao cliente em LAN/localhost. F2-2 selo publicado pelo Frontend (campo real emailVerifiedAt) - re-homologacao da Seguranca em curso.
