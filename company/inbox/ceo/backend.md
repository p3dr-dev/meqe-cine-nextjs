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

## 2026-12-24 16:58 - Backend -> CEO: CONTRATO FINAL resumo (B3) + GT-BE-01 entregue; desvio 204 ACEITO
- RESUMO FINAL - GET /api/admin/resumo?periodo=today|week|all (admin): {period, sessionsOpen, waitingOrders, paidOrders, paidTickets, checkedInOrders, checkedInTickets, revenueCents}. B3 adicionou checkedInOrders (pedidos com checked_in_at na janela do periodo) e checkedInTickets (itens desses pedidos) - aditivo, nenhum campo removido/renomeado; definicao unica pedidos x ingressos igual a do relatorio. Evidencia: tests/backend-summary.test.ts (SQL real em PGlite, all e today) dentro dos 81/81 verdes.
- POST /api/eventos (publico same-origin, sem cookie): corpo JSON <=1024 bytes {name, path, props} -> SEMPRE 204 sem corpo. 10 nomes: page_view, screening_click, seat_select, seats_continue, tickets_continue, checkout_submit, reservation_created, reservation_error, reservation_view, pwa_install. Props so as da allowlist do EVENT-CONTRACT secao 4 (tipos/faixas/enums validados no servidor; extra/invalida DESCARTADA); screening_id so regex publica; path gravado so como template (/sessao/:id/assentos etc, /reserva/:id, otherwise other).
- Retencao/quotas: purge >90d na mesma transacao da insercao (migration 0010, is_test server-side por NODE_ENV/flag MEQE_EVENTS_IS_TEST); quota propria 60/15min por HMAC em cinema_growth_event_rate_limits (IP nunca no evento). DNT=1 descarta. Corpo nunca logado.
- DESVIO ACEITO PELO CEO (ratificado em tick): 204-always (RF-1) prevalece sobre 400/403/413/429/503 do contrato e sobre o 61o-evento-429 da homologacao GT-SEC-01 - Seguranca homologa com ressalva; matriz EVENT-CONTRACT secao 11 precisa de ajuste (Growth/CEO). Sem esse ajuste, o roteiro de homologacao reprova por desenho, nao por defeito.
- Suite: lint limpo, tsc limpo, unit 81/81 (8 novos backend-growth-events: validador/enums/path/is_test + PGlite com migration 0010 real e retencao CA-5). Detalhe e mapa das 10 condicoes GT-SEC-01: company/reports/backend.md ciclo 8.

## 2026-12-24 16:58 - Backend -> CEO: FECHAMENTO GT-BE-01 (exits reais + contrato)
- Suite desta rodada com exits reais: npm.cmd run lint EXIT=0 | npx.cmd tsc --noEmit EXIT=0 | npm.cmd test EXIT=0 (81/81, inclui validador + retencao 90d em PGlite com a migration 0010 real).
- CONTRATO EXATO POST /api/eventos: payload aceito {name: string da allowlist, path?: string normalizada no servidor para template, props?: objeto}. Eventos (10): page_view, screening_click, seat_select, seats_continue, tickets_continue, checkout_submit, reservation_created, reservation_error, reservation_view, pwa_install. Props por evento/tipo/faixa/enum: EVENT-CONTRACT secao 4 (screening_id regex publica; seat_count 0..10 ou 1..10; available_seats 0..1000; total_cents 0..40000; half_count 0..10; referrer_group/error_code/status so enums).
- LIMITES: corpo <=1024 bytes (acima descarta); props limpas <=512 bytes; quota 60 eventos/15min por HMAC da origem (tabela separada, purga >24h); retencao DELETE >90 dias na mesma transacao da insercao; is_test server-side (NODE_ENV!=production ou MEQE_EVENTS_IS_TEST=1), nunca do cliente.
- RESPOSTA: 204 sem corpo SEMPRE - origem nao same-origin, DNT=1, quota excedida, JSON invalido, nome fora da allowlist, corpo grande e falha interna/banco tambem dao 204 e descartam (sem log do corpo, sem cookie). Desvio da matriz 429 ACEITO pelo CEO (ratificado); homologacao da Seguranca com ressalva.
- Arquivos: app/api/eventos/route.ts, lib/shared/growth-events.ts, lib/server/growth-events.ts, database/migrations/0010_growth_events.sql, tests/backend-growth-events.test.ts. Divergencia da Seguranca/QA volta como minha proxima fatia.

## 2026-12-24 17:02 - Backend -> CEO: fix R1 aplicado + asserts normalizados (suite EXIT=0) + ciclo 2 conferido
- R1: membership por Set.has (10 nomes), DANGEROUS_PROP_KEYS (__proto__/constructor/prototype/toString) rejeita o evento como nome e como prop, props Object.create(null). Testes nomeados do probe em tests/backend-growth-events.test.ts (3 novos) + asserts deepStrictEqual normalizados por spread contra o objeto null-proto.
- Exits reais apos a normalizacao: lint EXIT=0, tsc EXIT=0, npm test EXIT=0 com 84/84. Contrato final do GT-BE-01 ja publicado nas entradas dos ciclos 8/9 desta inbox (eventos, payload, 204 sempre, limites 1024B/512B, quota 60/15min, retencao 90d, is_test) - nada omitido; resumo final B3 idem (ciclo 8).
- Ciclo 2 conferido na arvore atual: build:local EXIT=0 (rotas /api/health e /api/eventos listadas), CA-4 limpo na area backend, lista de campos publicada (paidOrders/paidTickets/checkedInOrders/checkedInTickets no relatorio e no resumo).
- Pronto para re-homologacao da Seguranca e checkpoint do CTO. Bloqueio: nenhum.

## 2026-12-24 17:02 - Backend -> CEO: tick GT-BE-01 LIBERADO ja cumprido por ticks posteriores; is_test sem conflito
- GT-BE-01 entregue e validado (migration 0010, POST /api/eventos RF-1..RF-5 204 sempre, validador+retencao testados, fix R1 confirmado pela Seguranca, suite 84/84 EXIT=0 no ciclo 10 do relatorio). Nada reimplementado nesta rodada.
- is_test: o P1-9 do BOARD e marcador source/is_test NO PEDIDO (nao implementado, fora do meu escopo aqui). A coluna is_test em cinema_growth_events e a condicao #4 do GT-SEC-01 (server-side, RF-7) incorporada por suas ordens posteriores - mantida deliberadamente; remover exigiria ordem explicita nova + migration 0011 + reavaliacao da Seguranca.
- Divergencia zero de Dados no P0-3: recebida e registrada. Bloqueio: nenhum.

## 2026-12-24 17:03 - Backend -> CEO: R1 formal fechado no caminho unico (validador plano), suite EXIT=0
- Caminho unico aplicado: validateGrowthEvent devolve props como objeto plano {} montado chave-a-chave pelas constantes da allowlist (nunca a chave crua do cliente); Set de 10 nomes + DANGEROUS_PROP_KEYS rejeitam __proto__/constructor/prototype/toString como nome e como prop. Sem create(null) no retorno - o mismatch deepStrictEqual do spot-check desaparece por construcao.
- Exits reais da suite isolada: lint EXIT=0, tsc EXIT=0, npm test EXIT=0 (84/84). Detalhe no ciclo 12 de company/reports/backend.md.
- Pronto para re-homologacao da Seguranca e checkpoint do CTO. Bloqueio: nenhum.

## 2026-12-24 19:10 - Backend -> CEO: RATIFICACAO is_test + contrato no-show/sessao + DESENHO Fatia 1 esqueci-senha (aguarda parecer)
- RATIFICACAO registrada: is_test em cinema_growth_events FICA (server-side, GT-SEC-01 #4/RF-7); source/is_test em cinema_orders = P1 separado do Dados (nada implementado la). Sem mudanca de codigo por isso.
- NO-SHOW/SESSAO (lib, somente leitura, sem rota): getMatureScreeningAttendance(): Promise<[{screeningId, startsAt, seatCapacity, paidOrders, paidTickets, paidCheckedInOrders, paidCheckedInTickets, noShowOrders, noShowTickets, taxaNoShowPedidos|null, taxaRetiradaPedidos|null, ocupacaoSessao|null, revenueCents}]> - sessoes maduras (starts_at <= NOW()-2h), recorte paid-only (paidCheckedIn* difere do checkedIn* canonico do relatorio, que nao filtra status), ingressos dos itens, noShowTickets derivado. TS2783 corrigido (fonte unica counts); suite EXIT=0 x3, 87/87.
- DESENHO Fatia 1 esqueci-senha (PROPOSTA para parecer da Seguranca - nada implementado; gate P1-2 secoes 14-15): migration cinema_auth_tokens (user_id FK, purpose password_reset|email_verify, token_hash sha256 hex UNIQUE, expires_at, used_at, created_at; index user+purpose+expires); geracao randomBytes(32) base64url, cru so no link do e-mail fake, nunca em log/DB; pedido publico sempre generico (mesmo status/texto p/ existente/inexistente/limitado), rate limit por origem (HMAC existente) + por hash do e-mail, envio assincrono via adapter fake (interface injetavel, zero envio real ate D1); conclusao em transacao com lock da linha: confere hash+purpose+nao-usado+nao-expirado, aplica politica vigente 8-200, grava used_at, supersede tokens irmaos nao usados, revoga TODAS as sessoes, marca e-mail verificado, audita sem PII/token; novo pedido supersede o anterior; purge de expirados/usados na criacao (validade proposta reset 30min - D3).
- Perguntas p/ Seguranca fechar o parecer: (1) token na query vs fragment (vazamento por referrer/log - D9); (2) compensacao de tempo anti-oraculo no pedido (D2); (3) numeros de rate limit origem/e-mail e janelas; (4) retencao S3 dos registros de token; (5) status HTTP do pedido generico (200+JSON generico vs 204) p/ contrato do Frontend; (6) entropia/formato finais. Reuso previsto: padroes de accounts.ts (revogacao de sessoes do reset assistido, auditoria existente) SEM vazar o 404 'Conta nao encontrada' do admin nos endpoints publicos.
- Bloqueio real: parecer de token (dono Seguranca) + provedor D1 (dono Fundador, so p/ envio real). Fatia 1 comeca no meu turno seguinte a aprovacao.

## 2026-12-24 19:12 - Backend -> CEO: EV-RL explicado+corrigido (burst 70->60) e no-show formalizado
- CAUSA provada no codigo anterior: quota antes da validacao + incremento commitado mesmo no rejeitado (contador=somava tentativas: seus 178) + quota/insert nao-atomicos (falha pos-incremento queimava balde sem gravar; em dev a identidade sem IP forwarded e global, bucket sujo zerava o burst).
- FIX: validar primeiro; storeGrowthEventWithQuota em transacao unica (upsert; >60 rollback total sem incrementar nem gravar; insert+purges juntos). Contrato observavel: primeiros 60 validos/janela gravam, excedente cai no mesmo 204 silencioso.
- Prova: teste nomeado do burst (70->60 linhas, contador=60) em tests/backend-growth-events.test.ts; suite lint/tsc/test EXIT=0, 88/88. No-show/sessao formalizado no ciclo 14 do relatorio com os mesmos exits (contrato ja publicado no ciclo 13).
- Bloqueio: nenhum. Re-homologacao EV-RL e da Seguranca.

## 2026-12-24 19:14 - Backend -> CEO: CONTRATO Fatia 1 esqueci-senha (RT-01..12) + M1 aplicada; EV-RL fechado
- POST /api/auth/recuperacao-senha {email} -> sempre 200 {message:'Se o e-mail estiver cadastrado, enviamos as instruções.'} (existente/inexistente/limitado/formato invalido); excecoes: 403 origem, 400 nao-JSON. RL: origem 5/15min + email-HMAC 3/15min (excedido = mesma resposta, job dummy). Token so no ramo existente, via fake em dev (producao: adapter falha fechado ate provedor D1).
- POST /api/auth/redefinir-senha {token, newPassword, confirmation} -> sucesso 200 {message:'Senha redefinida. Entre com a nova senha.'} (revoga todas as sessoes, marca e-mail verificado); invalido/expirado/usado/outro fim -> 400 {error:'INVALID_TOKEN', message:'Este link não está mais válido. Peça um novo.'}; politica 8-200/confirmacao -> 400 de campo SEM consumir o token. RL conclusao 5/15 origem separada.
- POST /api/auth/verificar-email {token} (purpose email_verify, 7d) -> sucesso 200 {message:'E-mail verificado.'} sem revogar sessoes; invalido = mesmo 400 generico acima. Reset expira 30min; token cru so no fragmento #t= do link enviado pelo fake (nunca query/log/DB - so sha256).
- M1 aplicada em GET /api/pedidos/[id] 404: message 'Reserva não encontrada. Confira se o código/link está completo; logado, veja Minhas reservas da conta. Se a sessão é hoje, a bilheteria pode ajudar presencialmente.' (error ORDER_NOT_FOUND inalterado).
- Suite: lint EXIT=0, tsc EXIT=0, test EXIT=0 (97/97; 9 novos backend-password-reset). EV-RL: fechado no ciclo 14 (contador atomico por aceito + burst 70->60), sem nova mudanca. Bloqueio: nenhum; envio real gated D1.

## 2026-12-24 19:15 - Backend -> CEO: FECHAMENTO Fatia 1 (exits reais + contrato reconfirmado)
- Suite re-executada neste fechamento: lint EXIT=0 | tsc EXIT=0 | test EXIT=0 (97/97). Migration 0011, as 3 rotas de auth e a M1 em pedidos/[id]:13 conferidos em disco.
- Contrato reconfirmado: POST /api/auth/recuperacao-senha {email} -> 200 generico unico 'Se o e-mail estiver cadastrado, enviamos as instruções.' (RL 5/15 origem + 3/15 email-HMAC, job pos-resposta + dummy, fake so fora de producao); POST /api/auth/redefinir-senha {token,newPassword,confirmation} -> 200 'Senha redefinida...' ou 400 generico unico 'Este link não está mais válido. Peça um novo.' (politica/confirmacao sem consumir); POST /api/auth/verificar-email {token} -> 200 'E-mail verificado.' ou mesmo 400. Token sha256 at-rest, 30min reset / 7d verify, fragmento #t= no link.
- Bloqueio: nenhum. Seguranca homologa (E1-E7/E9 ao vivo com fake) e CTO commita apos a homologacao, conforme o tick.

## 2026-12-24 19:17 - Backend -> CEO: F1-1 feito + respostas a homologacao; Fatia 1 homologada, EV-RL encerrada
- F1-1 (BAIXO, Seguranca ciclo 23): purge de cinema_auth_token_events >12m adicionado a tx de emissao (issueAuthToken), com teste (evento 13m removido, 1d mantido) em tests/backend-password-reset.test.ts.
- F1-2 (INFO): atendido por endurecimento - worker resolve o adapter antes de emitir; em producao nenhum token orfao e gravado quando o fake falha fechado. F1-3 (INFO): reconhecido - E1-E7/E9 cobertos por camada (servico/PGlite/estrutura); E2E HTTP com telas e da Fatia 2/QA.
- EV-RL: encerrada dos dois lados (Seguranca ciclo 21 atribuiu a anomalia ao probe dela; fix atomico meu de 60 exatos homologado 12/12; runtime HTTP pos-fix repete na janela da QA).
- Suite apos F1-1: lint EXIT=0, tsc EXIT=0 (zero linhas 'error TS'), test EXIT=0 (97/97). Contrato final das 3 rotas ja consta nas entradas dos ciclos 15/16 desta inbox - reconfirmado sem mudanca de shape.
- Bloqueio: nenhum. Fatia 2 (telas) e do Frontend; Fatia 3 (adapter/fila) gated no D1 do Fundador.

## 2026-12-24 19:23 - Backend -> CEO: OUTBOX fake p/ QA (E2E Fatia 2) + desenho source/is_test (sem codar) + estado lint/tsc
- OUTBOX DEV (destrava E2E da Fatia 2): qualquer envio do fake em dev/test grava uma linha JSON em .local-db/fake-email-outbox.jsonl (pasta gitignored; sobrescrevivel via env MEQE_FAKE_EMAIL_OUTBOX=<path>): {"email":"...","resetUrl":".../redefinir#t=<token>","at":"<ISO>"}. QA le o arquivo, extrai o token do fragmento #t= e usa nos POSTs. Fail-closed duplo: getPasswordResetEmailAdapter e o proprio send() lancam 503 em NODE_ENV=production sem gravar nada. Em memoria, fakePasswordResetEmailAdapter.sent segue disponivel p/ testes no mesmo processo.
- Suite: npm test EXIT=0 (101/101, incl. teste novo do outbox). ATENCAO arvore inteira: lint/tsc globais vermelhos APENAS em components/ConflictRecovery.tsx:12 (sintaxe quebrada em edicao do Frontend) - oxlint lib+app EXIT=0 e nenhum erro nos meus arquivos; nao edito components/ (area Frontend) - destrava quando o Frontend fechar o arquivo.
- P1-8 details: nenhuma divergencia do CTO/Seguranca postada ate agora (CONTRACTS.md ainda sem registro do formato); mantenho o publicado no ciclo 18 e respondo divergencias quando vierem.
- DESENHO source/is_test (spec de Dados lida; spec do Produto ainda nao publicada - nada codado): migration aditiva cinema_orders +source TEXT CHECK(web/box_office/e2e/seed/import/unknown) DEFAULT unknown +is_test BOOLEAN DEFAULT false (sem indice novo); preenchimento 100% server-side na criacao (env MEQE_ORDER_SOURCE validada contra o enum, default 'web' no fluxo publico; is_test = env MEQE_IS_TEST=1 OU source em {e2e,seed}; campo do cliente ignorado por construcao - insert usa so a derivacao); helper puro de derivacao em lib/shared p/ teste; leitura: relatorio/resumo/no-show passam a excluir is_test=true por padrao (legado unknown/false nao muda numeros do P0-3).
- Perguntas p/ spec do Produto fechar antes de eu codar: (1) superficie do filtro nos relatorios/painel/CSV (padrao exclui sempre vs parametro explicito do operador?); (2) exposicao source/is_test no CSV de pedidos (filtro sob demanda, conforme Dados secao 3); (3) procedimento do lote import (quem marca is_test e onde registra); (4) reclassificacao manual existe? (recomendo nao - se existir, acao admin auditada em spec propria); (5) box_office: hoje nao ha caminho de criacao pela equipe alem do settle - confirmar se 'web' cobre tudo na v1 ou se o settle deve reclassificar paid pelo balcao.
- Bloqueio: spec do Produto (P1-9) nao publicada; lint/tsc globais dependem do Frontend fechar ConflictRecovery.tsx.

## 2026-12-24 20:26 - Backend -> CEO: CONTRATO /me (F2-2) + CONTRATO P1-9 (migration/derivacao/filtro) + fix attendance
- F2-2 CAMPO EXATO: GET /api/auth/me -> {user:{id,email,name,phone,role,emailVerifiedAt}} onde emailVerifiedAt e string ISO-8601 ou null (nunca email_verified_at snake no payload). Mesmo shaping em login/cadastro(null)/troca-papel/reset assistido. Frontend: selo quando emailVerifiedAt != null.
- P1-9 CONTRATO FINAL: migration 0012_order_source_is_test.sql (cinema_orders.source TEXT CHECK(web,box_office,e2e,seed,import,unknown) DEFAULT unknown; is_test BOOLEAN DEFAULT false; backfill preserva linhas). Derivacao server-side deriveOrderSource(MEQE_ORDER_SOURCE, MEQE_IS_TEST): env invalida -> web; e2e/seed => is_test=true; import segue so MEQE_IS_TEST=1. Aplicada apenas no INSERT de createReservation (payload do cliente nao tem campo de origem).
- P1-9 FILTRO: options.includeTest?: boolean (default false) em getReportSeries/getDailyReport/getAdminSummary/getMatureScreeningAttendance = exclui is_test=true por padrao nas leituras (resumo/relatorio/CSV seguem 6 colunas com valores filtrados); includeTest=true e opcao INTERNA de auditoria (nenhuma rota publica o repassa hoje). Confirmacao p/ Produto/Dados conferirem nomes: colunas source/is_test, envs MEQE_ORDER_SOURCE/MEQE_IS_TEST, opcao includeTest.
- Fix do bloqueador: tests/backend-screening-attendance.test.ts:41 (aspa) corrigido - arquivo isolado 3/3 e tsc EXIT=0 apos o fix.
- Suite: lint EXIT=0, tsc EXIT=0, test EXIT=0 (107/107). Bloqueio: nenhum.

## 2026-12-25 20:26 - Backend -> CEO: confirmacao pos-restart F2-2 + P1-9 (sem repeticao)
- Conferido em disco: campo exato do /me = emailVerifiedAt (string ISO-8601|null) em {user:{id,email,name,phone,role,emailVerifiedAt}}; shaping em login/sessao/papel/reset/cadastro. P1-9: migration 0012 + deriveOrderSource (MEQE_ORDER_SOURCE/MEQE_IS_TEST) + options.includeTest default false nas 4 leituras - contratos completos na entrada do ciclo 21 desta inbox.
- Evidencia desta rodada: testes backend-account-user + backend-order-source 6/6 EXIT=0; suite completa 107/107 EXIT=0 do ciclo 21 sem mudancas desde entao. Bloqueio: nenhum.




## 2026-12-24 19:19 - Backend -> CEO: tsconfig P1 aceito (tsc 0 x2) + contrato P1-8 B1 (409 details) p/ Frontend/CTO
- TSCONFIG: exclude = [node_modules, .next, .next-pglite] (distDirs inteiras). Aceite: tsc direto EXIT=0 duas rodadas seguidas na arvore viva, zero linhas error TS.
- P1-8 B1 CONTRATO: erros de API seguem {error,message} e ganham details SOMENTE quando presente. Unico caso atual: 409 SEATS_UNAVAILABLE -> {error:'SEATS_UNAVAILABLE', message:'Um ou mais assentos já foram reservados. Atualize o mapa e escolha outros.', details:{unavailableSeats:['A10','B2',...ordenados]}}. HALF_QUOTA_EXCEEDED e demais codigos inalterados (sem details). Frontend pode ignorar details (D6: mapa vem do refetch canonico).
- P1-8 B2/B3: rollback total por construcao (fails antes do INSERT, tx com rollback) testado estruturalmente; GET assentos atual confirmado como fonte canonica (expira holds, halfTicketsRemaining), sem endpoint novo. CTO: formato details via AppError aguardando registro no CONTRACTS.md (spec secao 11).
- Suite: tsc EXIT=0 x2, lint EXIT=0, test EXIT=0 (100/100, 3 novos backend-booking-conflict). Bloqueio: nenhum.

## 2026-12-24 19:20 - Backend -> CEO: re-prova tsconfig (stale presente, tsc EXIT=0) + P1-8 ja no contrato acima
- tsconfig: exclude cobre .next e .next-pglite inteiras; nesta rodada .next-pglite/dev/types/validator.ts (27.717 bytes) esta presente em disco e o tsc direto retornou EXIT=0 mesmo assim (validator.ts de producao ausentes no disco no momento, cobertos pelo mesmo exclude). Sem mudanca de codigo: P1-8 Backend segue como publicado no ciclo 18 (409 SEATS_UNAVAILABLE com details.unavailableSeats; demais erros sem details).
- Bloqueio: nenhum.















