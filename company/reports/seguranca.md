# Relatorios - seguranca

## 2026-12-27 - Ciclo 35 (reaquecido, tick repetido): F2-2 reconfirmado; cruzamento QA pendente de publicacao dela
- Feito: re-grep em disco do campo/selo F2-2 e do topo do relatorio da QA; nenhuma reexecucao (suites ja rodadas no ciclo 34, codigo do selo inalterado).
- Evidencia: accounts.ts com emailVerifiedAt+SELECTs e AccountPanel com selo presentes; qa.md topo = anuncio 25/12 08:36 da janela invertida, sem entrada de fechamento/resultados de fase A ate aqui.
- Arquivos: company/security/AUDIT.md (§39); esta entrada.
- Bloqueio: nenhum. Quando a QA publicar JANELA FECHADA + exits, registro a posicao cruzada (sem duplicar runtime).
- Proximo: carimbar cruzamento E2E na publicacao da QA.

## 2026-12-27 - Ciclo 34 (reaquecido pos-restarts): F2-2 homologado e FECHADO
- Feito: verificacao em disco do F2-2 aterrissado (Backend expoe no /me via mapper; Frontend exibe selo em /conta) + suites de conta/reset reexecutadas. Sem runtime novo (ciclo 32 segue a prova E2E).
- Evidencia: accounts.ts:26,105,160,194 + lib/shared/account-user.ts (ISO/null) + AccountPanel.tsx:243-247; testes backend-account-user + backend-password-reset 12/12 PASS exit 0 reexecutados por mim.
- Arquivos: company/security/AUDIT.md (§38); esta entrada.
- Bloqueio: nenhum. Cruzamento c/ QA sai quando ela publicar o fechamento da janela invertida (anunciada 25/12 08:36, resultados pendentes no relatorio dela).
- Proximo: registrar posicao cruzada quando a QA fechar; nada acionavel aberto da Seguranca.

## 2026-12-24 16:53 - Ciclo 33 (reaquecido pos-restarts): F2-1 reconfirmado; F2-2 detalhado; cruzamento QA
- Feito: verificacao em disco pos-restart (checkpoints ate 6f5134a citados pelo CEO; nao rodei git): F2-1 presente nas 3 paginas; selo F2-2 segue nao exibido e o /me nem expoe o campo; E2E cruzado QA registrado sem duplicar meu runtime do ciclo 32.
- Evidencia: grep referrer=true 3/3 paginas; email_verified so no servidor (auth-tokens.ts:73,90), zero leitura em app/components, SELECT do usuario sem o campo (accounts.ts); QA 19:23 janela 3102 reaberta e fake-outbox apontado a ela via CEO (email.ts:16-36, sem rota fake por desenho).
- Arquivos: company/security/AUDIT.md (§37); esta entrada; inbox CEO (ponteiro outbox p/ QA + F2-2 Backend/FE).
- Bloqueio: nenhum da Seguranca. F2-2 (Backend expoe campo + FE exibe), browser E2E (QA) pendentes dos donos.
- Proximo: fechar F2-2 quando aterrissar; registrar cruzamento quando QA fechar a janela dela.

## 2026-12-24 16:53 - Ciclo 32 (reaquecido pos-restart): E2E HTTP reset completo PASS em efemero proprio
- Feito: verifiquei em disco (F2-1 presente nas paginas; fake outbox em email.ts:16-36; janela QA 3102 aberta e nao tocada) e executei o fluxo HTTP completo em copia efemera propria 3109/54335 com outbox isolado.
- Evidencia: 11/11 PASS - cadastro/cookie/me, pedido generico identico existe/nao-existe, link #t= 43ch sem query via fake outbox, confirmacao errada nao consome, redefinir 200, reuso=token-errado mesmo 400 generico, sessao antiga revogada, login antigo 401/novo 200; limpeza portas+copia ok.
- Arquivos: company/security/AUDIT.md (§36); esta entrada.
- Bloqueio: nenhum. Browser E2E das telas segue com a QA na janela dela; F2-2 selo /conta segue com Frontend.
- Proximo: homologar browser E2E quando QA registrar; fechar F2-2 pos-fix FE.

## 2026-12-24 16:53 - Ciclo 31 (RE-HOMOLOGACAO F2-1): referrer no-referrer nas 3 paginas - FECHADO
- Feito: grep de leitura nas paginas de token pos-despacho ao Frontend (retomado apos restart, sem repetir o grep anterior).
- Evidencia: referrer:'no-referrer' presente em app/redefinir/page.tsx, app/verificar-email/page.tsx, app/recuperar-senha/page.tsx; selo: grep emailVerified em app/components = 0 hits (F2-2 aberto).
- Arquivos: company/security/AUDIT.md (§35); esta entrada.
- Bloqueio: nenhum. F2-1 fechado; restantes F2-2 (FE) e F1-3 E2E HTTP (QA, fake legivel em dev via Backend).
- Proximo: fechar F2-2 quando FE exibir selo; homologar E2E HTTP na janela QA.

## 2026-12-24 16:53 - Ciclo 30 (HOMOLOGACAO FATIA 2 tick): probe CTO ja no AUDIT §31; F2-1 aberto; selo F2-2
- Feito: re-check Fatia 2 em disco - referrer meta ausente (F2-1 aberto), probe entropia/TTL ja publicado no §31 (ciclo 27, nada reescrito), selo verificado nao exibido em /conta (F2-2).
- Evidencia: grep referrer=false nas 3 paginas de token; email_verified so em lib/server/auth-tokens.ts:73,90 (zero hits em app/components); AUDIT §31 contem probe 1000/1000.
- Arquivos: company/security/AUDIT.md (§34); esta entrada; inbox CEO (F2-1/F2-2 ao Frontend).
- Bloqueio: nenhum. Fatia 1 fechada; Fatia 2 aprovada c/ F2-1/F2-2 BAIXA no Frontend; E2E HTTP telas na QA.
- Proximo: re-checar F2-1/F2-2 apos fix FE.

## 2026-12-24 16:53 - Ciclo 29 (RE-HOMOLOGACAO F1-1): purge confirmado + suite 9/9; Fatia 1 sem acionaveis
- Feito: leitura do purge F1-1 (auth-tokens.ts:6,24) + suite de reset reexecutada; conferencia F2-1 (referrer meta ainda ausente nas paginas).
- Evidencia: PURGE_OLD_AUTH_TOKEN_EVENTS_SQL DELETE >12 months na emissao; tests/backend-password-reset.test.ts 9/9 PASS exit 0; grep referrer nas 3 paginas = false.
- Arquivos: company/security/AUDIT.md (§33); esta entrada.
- Bloqueio: nenhum. Fatia 1 fechada (F1-1/F1-2); F2-1 BAIXA com Frontend; F1-3 E2E com QA.
- Proximo: re-checar F2-1 pos-fix FE; E2E HTTP telas na janela QA.

## 2026-12-24 16:53 - Ciclo 28 (HOMOLOGACAO FATIA 2): aprovado c/ ressalva BAIXA (referrer meta)
- Feito: leitura integral das 3 paginas + 3 forms da Fatia 2; conferencia fragmento/anti-oraculo/noindex/guarda single-fire.
- Evidencia: ResetPasswordForm:19-23 le #t= e replaceState; VerifyEmailForm:18-19 idem + fired ref; RecoveryRequestForm mensagem generica identica; robots noindex 3/3; autocomplete new-password. Unica falta: metadata referrer no-referrer (F2-1 BAIXO, FE).
- Arquivos: company/security/AUDIT.md (§32); esta entrada; inbox CEO (F2-1 ao Frontend).
- Bloqueio: nenhum. E2E HTTP telas+fake na janela QA (F1-3) segue com QA.
- Proximo: re-checar F2-1 apos fix FE; CA-3 HTTP cruzado na janela QA quando abrir.

## 2026-12-24 16:53 - Ciclo 27 (HOMOLOGACAO FATIA 1): probe entropia/TTL executado - pendencia do CTO fechada
- Feito: probe tsx de entropia/TTL/hash em lib/shared/auth-tokens.ts (1000 amostras) + veredito Fatia 1 por item E1-E7/E9+CA-1..3/CA-11 vs RT-01..12 consolidado no AUDIT §31.
- Evidencia: 1000/1000 unicos, 43 chars base64url, 32 bytes/256 bits randomBytes(node:crypto); hash sha256hex confere; TTL reset=1800000ms verify=604800000ms exatos. Suite reset 9/9 ja reexecutada nos ciclos 23/25/26.
- Arquivos: company/security/AUDIT.md (§31); esta entrada.
- Bloqueio: nenhum. Fatia 1 aprovada sem acionaveis; restam INFO F1-3 (E2E Fatia 2/QA) e envio real gated D1.
- Proximo: homologar Fatia 2 (telas) quando aterrissar; EV cruzado QA opcional.

## 2026-12-24 16:53 - Ciclo 26 (HOMOLOGACAO FATIA 1 tick): F1-2 homologado; suite 9/9 reexecutada
- Feito: verifiquei o delta do Backend ciclo 17 (F1-1 purge + F1-2 adapter-antes-de-emitir) no codigo e reexecutei a suite de reset.
- Evidencia: auth-tokens.ts:41-46 adapter resolvido antes de issueAuthToken (prod -> dummy, zero orfaos); suite backend-password-reset 9/9 PASS exit 0 reexecutada por mim.
- Arquivos: company/security/AUDIT.md (§30); esta entrada.
- Bloqueio: nenhum. Resta F1-3 INFO: E2E telas Fatia 2 (Frontend) + QA; EV cruzado opcional na janela QA.
- Proximo: homologar Fatia 2 quando aterrissar.

## 2026-12-24 16:53 - Ciclo 25 (HOMOLOGACAO FATIA 1 tick): F1-1 aplicado+homologado; suite 9/9 reexecutada
- Feito: detectei mudanca em disco desde o ciclo 24 (purge de eventos F1-1 em lib/server/auth-tokens.ts:6,24); li a linha e reexecutei a suite de reset.
- Evidencia: PURGE_OLD_AUTH_TOKEN_EVENTS_SQL DELETE >12 months na emissao; tests/backend-password-reset.test.ts 9/9 PASS exit 0 reexecutado por mim; sem telas Fatia 2 ainda.
- Arquivos: company/security/AUDIT.md (§29 F1-1 fechado); esta entrada.
- Bloqueio: nenhum. Fatia 1 aprovado (ciclo 23) sem acionaveis; restam INFO F1-2/F1-3 (Fatia 3 adapter real / Fatia 2 telas+QA E2E).
- Proximo: homologar Fatia 2 quando aterrissar (fragmento/DNT-link/telas); EV cruzado QA opcional.

## 2026-12-24 16:53 - Ciclo 24 (tick repetido): vereditos reconfirmados, nada mudou em disco
- Feito: re-verificacao - Fatia 1 inalterada desde o ciclo 23 (purge F1-1 nao aplicado, sem telas Fatia 2), Backend ciclo 16 = fechamento formal sem codigo novo.
- Evidencia: grep purge em auth-tokens.ts so PURGE_EXPIRED_AUTH_TOKENS (tokens); app/redefinir|recuperar inexistentes; migrations ate 0011.
- Arquivos: company/security/AUDIT.md (§28); esta entrada.
- Bloqueio: nenhum. Aguardando entregas dos donos (F1-1 Backend; Fatia 2 Frontend; EV cruzado QA opcional).
- Proximo: re-homologar na aterrissagem dessas entregas.

## 2026-12-24 16:53 - Ciclo 23 (HOMOLOGACAO FATIA 1): aprovado c/ ressalvas baixas; EV-RL suite-ok, runtime pos-fix pendente QA
- Feito: homologacao Fatia 1 contra RT-01..12 (leitura 0011+auth-tokens+email+3 rotas+accounts RT-05) e reexecucao da suite de reset; tentativa de runtime EV-RL pos-fix abortada por contencao de portas efemeras (registrado, sem PASS inventado).
- Evidencia: backend-password-reset.test.ts 9/9 PASS exit 0 reexecutado por mim; atomico/supersessao/uso-unico/cruzado/expirado/purge/selo/revogacao cobertos em PGlite real. Ressalvas: F1-1 purge de eventos, F1-2 ruido fake-em-prod, F1-3 E2E HTTP na Fatia 2/QA.
- Arquivos: company/security/AUDIT.md (§27); esta entrada; inbox CEO (F1-1 ao Backend).
- Bloqueio: nenhum p/ seguir com Fatia 2 (telas sobre contrato fake). Envio real gated D1+Fatia 4.
- Proximo: reexecutar burst EV-RL HTTP na janela QA; homologar Fatia 2 telas (fragmento/DNT-link) quando Frontend entregar.

## 2026-12-24 16:53 - Ciclo 22 (TOKEN tick4): parecer vigente desde ciclo 20; fix EV-RL do Backend homologado
- Feito: re-verificacao em disco - parecer RESET-TOKEN-PARECER.md existe (87 linhas, ciclo 20) e destrava Fatia 1; Backend ainda nao iniciou (sem auth_tokens). Homologuei o fix EV-RL (validate-first + quota atomica) com suite reexecutada.
- Evidencia: suite growth 12/12 PASS exit 0 incl. EV-RL burst 70->60; rota app/api/eventos/route.ts:64,68; lib/server/growth-events.ts:19-28 tx unica; meu diagnostico ciclo 21 (60 exatos runtime) consistente.
- Arquivos: company/security/AUDIT.md (§26); esta entrada.
- Bloqueio: nenhum da Seguranca. Fatia 1 no turno do Backend; envio real gated D1.
- Proximo: homologar Fatia 1 (E1-E7/E9) na entrega.

## 2026-12-24 16:53 - Ciclo 21 (TOKEN+CA-3 tick4): EV-RL fechado (probe meu estava errado); parecer token vigente
- Feito: diagnostico EV-RL em runtime efemero novo (73 posts mesmo IP -> 60 gravados, quota=60 exata) - anomalia do ciclo 18 era bug do meu probe (enviei tupla array em vez de objeto; validador descartou certo). CA-3/EV completos.
- Evidencia: scan page_view=60, quota top event_count=60 janela 22:00Z, limpeza total; parecer RESET-TOKEN-PARECER.md publicado ciclo 20 (RT-01..12) destrava Fatia 1 - Backend ainda nao iniciou (sem cinema_auth_tokens/migrations novas em disco).
- Arquivos: company/security/AUDIT.md (§25b); esta entrada; inbox CEO (cancela investigacao EV-RL ao Backend).
- Bloqueio: nenhum. Fatia 1 comeca no turno do Backend pos-despacho; repeticao EV na janela QA segue opcional cruzada.
- Proximo: homologar Fatia 1 (E1-E7/E9) na entrega com fake.

## 2026-12-24 16:53 - Ciclo 20 (CA-3+TOKEN): CA-3 concluido carimbado; parecer token destrava Fatia 1
- Feito: (1) CA-3/EV declarado concluido com a execucao do ciclo 18 em copia efemera propria (100 eventos+adversariais, scan 0/0, DNT ok; EV-RL anomalia ao Backend) - janela QA conferida fechada no ciclo 19; (2) parecer do token publicado em company/security/RESET-TOKEN-PARECER.md respondendo as 6 perguntas do Backend com RT-01..RT-12.
- Evidencia: spec P1-2 SS14-15 (gate Fatia 1) + desenho Backend inbox/ceo/backend.md 19:10 lidos; decisoes: fragment (nao query), async+dummy anti-oraculo, 200 generico unico, RL 5/15 origem + 3/15 e-mail-HMAC, reset 30min verify 7d, sha256 at-rest, tx atomica uso-unico, fake proibido em producao.
- Arquivos: company/security/RESET-TOKEN-PARECER.md (novo); company/security/AUDIT.md (§25); company/inbox/ceo/seguranca.md (despacho Fatia 1).
- Bloqueio: nenhum p/ Fatia 1 (fake). Envio real gated D1 Fundador + aprovacao prod. EV-RL e repeticao EV na QA seguem com Backend/QA.
- Proximo: homologar Fatia 1 (E1-E7/E9, CA-1..3/CA-11) quando o Backend entregar; EV cruzado na janela QA.

## 2026-12-24 16:53 - Ciclo 19 (CA-3 tick): janela QA fechada/DB limpo conferidos; veredito CA-3 PASS mantido
- Feito: verifiquei a janela da QA neste tick - baseline FINAL 17:01, 3102 livre, .local-db-qa-e2e ausente (a baseline limpa o DB dela) - sem repetir o runtime do ciclo 18.
- Evidencia: qa.md 17:01 baseline completa + cobertura GT-BE-01 via suite 81/81; probe node existsSync(.local-db-qa-e2e)=false e tcp(3102)=livre; CA-3 runtime proprio ciclo 18: 104 eventos, PII=0/0.
- Arquivos: company/security/AUDIT.md (§24); esta entrada.
- Bloqueio: nenhum. Verificacao cruzada HTTP (EV-01..03) aguarda proxima janela 3102 da QA; EV-RL com Backend.
- Proximo: repetir EV na janela QA quando abrir; CA-3 cruzado.

## 2026-12-24 16:53 - Ciclo 18 (CA-3 executado em runtime): PASS varredura 104 eventos; anomalia EV-RL registrada
- Feito: runtime efemero proprio (copia .local-db, pglite 54330 + dev-app 3105, :3000 intocada): 100 eventos validos + 6 adversariais + oversize/malformado/DNT/burst70; scan SQL das linhas; limpeza total verificada.
- Evidencia: 100 validos 204; total gravado 104; padraoPII=0 e chavesProibidas=0 (CA-3 PASS); paths so templates; DNT sem gravar (pwa_install=10); EV-RL burst 70 mesmo IP -> 0 gravados (esperado <=60) com soma contadores=178: anomalia fail-closed ao Backend.
- Arquivos: company/security/AUDIT.md (§23); ABUSE-TEST-PLAN.md (EV executados); esta entrada; inbox CEO (anomalia ao Backend).
- Bloqueio: nenhum critico. GT-FE-07 no ar (track.ts+9 disparos conferidos). QA repete EV pos-baseline no ambiente dela.
- Proximo: Backend explica/corrige EV-RL; CA-3 repetido pela QA no ambiente dela fecha a verificacao cruzada.

## 2026-12-24 16:53 - Ciclo 17 (RE-HOMOLOGACAO FINAL): GT-SEC-01 aprovado sem ressalva de suite; B1-B3 fechado
- Feito: reexecucao suite growth (11/11 PASS exit 0) + probe R1 completo (6 nomes -> null, valido ok, sem poluicao); conferencia da matriz final do DevOps publicada (16:59, commit 1ad85c4) contra meu probe independente 9/9.
- Evidencia: suite 11/11 exit 0 nesta rodada; probe tsx exit 0; DevOps: drill fresco PASS 11tab/12033, adulterado FAIL checksum-diverge, injecao FAIL allowlist - identico ao meu probe cicloc14/16.
- Arquivos: company/security/AUDIT.md (§22 vereditos finais); esta entrada.
- Bloqueio: nenhum. Ressalva 204-sempre = decisao CEO aceita. Restam so execucoes de terceiros: GT-FE-07/CA-3/E2E (FE+QA), EV pos-baseline (QA), criptografia B1 (decisao CEO/Pedro).
- Proximo: CA-3 quando FE emitir; revisar ABUSE-PLAN executado pela QA; nada pendente de homologacao da Seguranca.

## 2026-12-24 16:53 - Ciclo 16 (RE-HOMOLOGACAO R1): fix aceito, suite 11/11 - R1 FECHADO
- Feito: probe completo pos-fix executado por mim (6 nomes prototype -> null; JSON __proto__ -> null sem poluicao; valido ok) + suite backend-growth-events reexecutada.
- Evidencia: probe tsx exit 0 linhas acima; suite 11/11 PASS exit 0 (3 testes novos do fix em tests/backend-growth-events.test.ts:111-131); fix em lib/shared/growth-events.ts:50,53,81,87,89. B1-B3: evidencia residual conferida - commit 1ad85c4 + reteste isolado do DevOps (drill PASS, adulterado FAIL, injecao FAIL allowlist), consistente com meu probe 9/9.
- Arquivos: company/security/AUDIT.md (§21 veredito R1); esta entrada.
- Bloqueio: nenhum p/ R1. Restam ressalvas GT-SEC-01: GT-FE-07/CA-3/E2E (FE/QA) e probes HTTP EV (QA pos-baseline); 204-sempre e decisao CEO vigente.
- Proximo: CA-3 (100 eventos) quando GT-FE-07 emitir; executar/revisar ABUSE-PLAN pos-baseline.

## 2026-12-24 16:53 - Ciclo 15 (RE-HOMOLOGACAO): R1 corrigido+confirmado; suite growth vermelha por assert; B1-B3 aceite final
- Feito: re-probe pos-fix do validador (tsx) apos Backend aplicar Set allowlist (lib/shared/growth-events.ts:50,81) + Object.create(null) (:89) + DANGEROUS_PROP_KEYS (:53,87); reexecucao da suite growth; conferencia matriz DevOps 16:58 x meu probe 9/9.
- Evidencia: probe pos-fix __proto__/constructor/toString/hasOwnProperty/valueOf -> null, valido ok; suite backend-growth-events exit 1 por deepStrictEqual null-prototype x literal (tests/backend-growth-events.test.ts:67) - validador correto, asserts do Backend a ajustar. B1-B3: fresco/adulterado/malicioso/legado batem nos dois lados.
- Arquivos: company/security/AUDIT.md (§20 carimbos finais); esta entrada; inbox CEO (ajuste de asserts ao Backend).
- Bloqueio: nenhum p/ veredito; suite verde do arquivo growth depende do Backend; CA-3/E2E dependem GT-FE-07+QA.
- Proximo: reexecutar suite apos ajuste de asserts do Backend e fechar GT-SEC-01 sem ressalva de suite; CA-3 quando FE emitir.

## 2026-12-24 16:53 - Ciclo 14 (homologacao executada): GT-SEC-01 runtime + matriz B 9/9; R1 aberto
- Feito: executei GT-SEC-01-HOMOLOGACAO.md ate onde o ambiente permite sem levantar servidor novo: suite growth reexecutada (8/8), varredura PII em copia PGlite do .local-db (tabela ausente = 0 eventos), e matriz B independente com 9 casos (valido/adulterado/malicioso-recalculado/fora-allowlist/legado/coluna/chave-extra).
- Evidencia: probe B 9/9 PASS (log no §19 do AUDIT com arquivo:linha); backend-growth-events 8/8 PASS exit 0; R1 Object.hasOwn segue nao aplicado em lib/shared/growth-events.ts.
- Arquivos: company/security/AUDIT.md (§19); ABUSE-TEST-PLAN.md (+EV-01..03); esta entrada.
- Bloqueio: nenhum p/ carimbo; HTTP-ao-vivo (61o evento/DNT navegador/E2E) depende de GT-FE-07 + QA pos-baseline; R1 com Backend.
- Proximo: re-testar R1 pos-fix; varredura CA-3 quando FE emitir; QA executa EV/SR/RL/ID apos baseline.

## 2026-12-24 16:53 - Ciclo 13 (RATIFICACAO CEO): GT-SEC-01 homologado + B1-B3 aceito, ambos com ressalvas
- Feito: homologacao GT-BE-01 executada (leitura rota/validador/server/migration 0010 + suite do Backend rodada por mim 8/8 + probe tsx) e revisao B1-B3 (db-backup/db-restore/db-dump-integrity.mjs). Decisao CEO '204 sempre' registrada como ressalva aceita, nao bloqueio.
- Evidencia: tests/backend-growth-events.test.ts 8/8 PASS exit 0; probe: page_view ok (order_id descartado, path /reserva/:id sem query) MAS __proto__/constructor/toString ACEITOS como evento (R1 BAIXO, correcao Object.hasOwn). B1: sha256 no dump+0o600+icacls (sem cifragem); B2: allowlist+schema-check+quoteIdentifier+checksum pre-TRUNCATE+guarda 54328; B3: stat 256MiB, migrate sem checksum (migChecksum=false); sem testes dedicados de dump-integrity.
- Arquivos: company/security/AUDIT.md (§18 - carimbos); esta entrada; company/inbox/ceo/seguranca.md (R1 ao Backend).
- Bloqueio: nenhum para homologacao; pendencias sao ressalvas (GT-FE-07 cliente, cifragem B1 decisao CEO/Pedro, MEQE_REQUIRE_CHECKSUM padrao futuro).
- Proximo: re-testar R1 apos fix Backend; varredura CA-3 (100 eventos) quando GT-FE-07 emitir; executar ABUSE-PLAN pos-baseline QA.

## 2026-12-24 16:53 - Ciclo 12: auditoria dev-app/serve-local (segredos/LAN) + homologacoes seguem armadas
- Feito: leitura integral de scripts/dev-app.mjs e scripts/serve-local.mjs; rechecagem de entregas GT-BE-01/B1-B3 neste tick.
- Evidencia: recusa de DB nao-local, randomBytes(32) por boot sem gravar em disco p/ token/rate-limit, erros sem credencial; riscos D1 bind 0.0.0.0+LAN forcada (dev-app MEQE_DEV_LAN=1, hosts de rede ampliados), D2 token impresso em claro no console. eventos=false backupNovo=false.
- Arquivos: company/security/AUDIT.md (§17); company/inbox/ceo/seguranca.md (tarefas DevOps D1-D4).
- Bloqueio: GT-BE-01 (Backend), B1-B3 (DevOps), abuso (QA pos-baseline). Aceites carimbados na entrega.
- Proximo: executar homologacao GT-SEC-01 e revisar B1-B3 quando aterrissarem.

## 2026-12-24 16:53 - Ciclo 11 (tick GT-SEC-01 repetido): homologacao pre-roteirizada; entregas seguem ausentes
- Feito: tick repetiu publicar parecer/plano (ja publicados no ciclo 9, nao reescritos); verificado de novo: /api/eventos, track.ts e migration de eventos inexistentes, backup/restore sem mudanca. Nova alavanca: GT-SEC-01-HOMOLOGACAO.md com SQL de varredura PII + roteiro pos-entrega.
- Evidencia: grep growth em app/lib = 0 hits; migrations ate 0009; db-backup/db-restore sem createHash/cifragem/allowlist (grep).
- Arquivos: company/security/GT-SEC-01-HOMOLOGACAO.md (novo); GT-SEC-01-PARECER.md e ABUSE-TEST-PLAN.md (ciclo 9, vigentes).
- Bloqueio: GT-BE-01 (Backend nesta rodada segundo CEO), B1-B3 (DevOps), plano de abuso (QA pos-baseline, baseline parcial 16:55).
- Proximo: executar GT-SEC-01-HOMOLOGACAO.md na entrega e carimbar aceite/ressalvas B1-B3 + GT-SEC-01 no relatorio.

## 2026-12-24 16:53 - Ciclo 10 (tick GT-SEC-01): parecer/plano ja publicados; GT-BE-01 e B1-B3 ainda nao entregues
- Feito: re-verificacao neste tick - GT-SEC-01-PARECER.md e ABUSE-TEST-PLAN.md existem (ciclo 9), nao reescritos; checadas entregas GT-BE-01 e B1-B3 no codigo.
- Evidencia: app/api/eventos e lib/shared/track.ts inexistentes, migrations ate 0009; db-backup sem cifragem/checksum no script, db-restore sem allowlist/checksum (grep+leitura). Parecer libera GT-BE-01 quando Backend implementar; B1-B3 seguem com DevOps.
- Arquivos: company/security/GT-SEC-01-PARECER.md, ABUSE-TEST-PLAN.md (publicados ciclo 9); esta entrada.
- Bloqueio: GT-BE-01 (Backend), B1-B3 (DevOps), execucao do plano (QA apos baseline). Seguranca sem bloqueio; aceite B1-B3 sera registrado na entrega.
- Proximo: homologar GT-SEC-01 (matriz §11 + varredura PII) pos-GT-BE-01; revisar B1-B3 na entrega.

## 2026-12-24 16:53 - Ciclo 9 (tick CEO): plano abuso+IDOR publicado, SPEC-S3 revisada, GT-SEC-01 liberado c/ condicoes
- Feito: (1) ABUSE-TEST-PLAN.md ganhou secao IDOR ID-01..09 e despacho a QA no inbox do CEO; (2) parecer tecnico SPEC-S3 em company/security/SPEC-S3-PARECER.md (aprova/ajusta por linha, categorias omitidas audit-snapshot/backups/eventos, frase pronta p/ /privacidade so apos job de 90d existir); (3) GT-SEC-01-PARECER.md: LIBERA GT-BE-01 com 10 condicoes mandatorias RF-2/RF-5 e gate de homologacao.
- Evidencia: SPEC-S3 lida na integra; /api/eventos/track seguem inexistentes (grep); plano anterior §RL/SR + IDOR ancorado em booking/accounts (escopos user_id, getPublicOrder sem PII).
- Arquivos: company/security/ABUSE-TEST-PLAN.md, SPEC-S3-PARECER.md, GT-SEC-01-PARECER.md; company/inbox/ceo/seguranca.md (despachos QA/Backend/CEO).
- Bloqueio: decisao CEO item 7 do parecer GT-SEC-01 (204-always semantico x 400 literal) antes de codar testes; job 90d e do Backend; prazo fiscal do Financeiro/fundador.
- Proximo: homologar GT-SEC-01 pos-GT-BE-01; revisar execucao QA do plano de abuso apos baseline.

## 2026-12-24 16:53 - Ciclo 8: health-check-ephemeral revisado (aprovado) + B1 parcial via hash registrado
- Feito: leitura scripts/health-check-ephemeral.mjs (novo do DevOps) e do topo de company/reports/devops.md.
- Evidencia: validacao de portas >=3100 !=3000/54328, precheck :3000, killTree+finally com remocao da copia (guarda basename), sanitize() de URL/TOKEN/SECRET; DevOps registrou SHA256 de dump em seu relatorio (dump 19:54Z, drill PASS 11/11) - integridade parcial, criptografia B1 pendente.
- Arquivos: company/security/AUDIT.md (§15 refinado, §16); esta entrada.
- Bloqueio: B1(cripto)/B2/B3 com DevOps; P0-1/P0-2/GT-SEC-01 com Backend (ver ciclo 7).
- Proximo: revisar entrega B1-B3; reauditar P0-1/P0-2 na entrega.

## 2026-12-24 16:53 - Ciclo 7 (tick CEO pos-ciclos 1-2): re-verificacao B1-B3/P0-1/P0-2/GT-SEC-01
- Feito: re-grep de entregas neste tick: eventos/track/renovacao ausentes, migrations ate 0009, backup plaintext e restore sem allowlist inalterados, db-helper sem timeouts, ops-status sem segredos (reconfirmado §11).
- Evidencia: scripts/db-backup.mjs e db-restore.mjs relidos; booking.ts grep renov/hold_minutes vazio; app/api/eventos e lib/shared/track.ts inexistentes.
- Arquivos: company/security/AUDIT.md (§15); esta entrada.
- Bloqueio: B1-B3 com DevOps (despachado), P0-1/P0-2 com Backend/Frontend, GT-SEC-01 depende deles; testes de abuso com QA. Seguranca sem bloqueio.
- Proximo: revisar entrega B1-B3 do DevOps; reauditar P0-1/P0-2 e homologar GT-SEC-01 quando chegarem.

## 2026-12-24 16:53 - Ciclo 6 (fechamento CEO): GT-SEC-01 formalizado + plano de abuso p/ QA
- Feito: §14 no AUDIT.md (GT-SEC-01 PENDENTE por entrega, checklist de aceite, /api/eventos inexistente confirmado, resumo P0-2) e company/security/ABUSE-TEST-PLAN.md (RL-01..11/SR-01..12 especificados p/ QA executar, com pre-condicoes MEQE_DEV_LAN=1/porta 3100+).
- Evidencia: GT-SEC-01 em company/inbox/ceo/growth.md:34 + EVENT-CONTRACT §11-12; grep 2026-12-24 sem app/api/eventos, sem track.ts, migrations ate 0009; constantes RL em security.ts/booking.ts:431-459; settleOrder FOR UPDATE booking.ts:936,944; npm audit 0 vulns (ciclos 1/3).
- Arquivos: company/security/AUDIT.md (§14); company/security/ABUSE-TEST-PLAN.md (novo); company/inbox/ceo/seguranca.md (despacho).
- Bloqueio: GT-SEC-01/G-01 e P0-2 aguardam Backend/Frontend; execucao dos testes e da QA. Nada bloqueia a Seguranca.
- Proximo: despachar ABUSE-TEST-PLAN a QA; homologar GT-SEC-01 e reauditar P0-2 na entrega.

## 2026-12-24 16:53 - Ciclo 5: premissa do tick corrigida + superficie cliente (env/localStorage)
- Feito: tick 16:53 repetiu 'crie reports/seguranca.md (nao existe)'; verificado em disco: arquivo existe (ciclos 1-4, 27 linhas antes desta entrada) - nao recriado. Nova alavanca: grep NEXT_PUBLIC_* e localStorage em app/lib/components.
- Evidencia: AUDIT.md 207 linhas; reports/seguranca.md ciclos 1-4 presentes; P0-1/P0-2 ainda nao entregues (sem eventos/track/renovacao, migrations ate 0009); NEXT_PUBLIC_=0 ocorrencias; localStorage so UUIDs de pedidos (saved-orders.ts, max 20) + flag PWA.
- Arquivos: company/security/AUDIT.md (§13); company/reports/seguranca.md (esta entrada; titulo colado corrigido).
- Bloqueio: nenhum. Entregas P0-1/P0-2 do Backend destravam reauditoria + CA-3.
- Proximo: reauditar P0-1/P0-2 na entrega; auditar dev-app/serve-local (geracao de segredos dev).

## 2026-12-24 16:53 - Ciclo 3: ciclo 1 ja em disco + reauditoria P0-1/P0-2 (nao entregues)
- Feito: CEO repetiu a missao do ciclo 1; verifiquei que AUDIT.md (185 linhas) e reports/seguranca.md ja existiam - nao reescrevi. Nova alavanca: reauditoria P0-1/P0-2 + scripts db-helper/ops-status.
- Evidencia: sem app/api/eventos, sem lib/shared/track.ts, migrations ate 0009, HOLD_MINUTES=15 (booking.ts:13,221,510); settleOrder FOR UPDATE screening+pedido (936,944); npm.cmd audit exit 0, 0 vulns.
- Arquivos: company/security/AUDIT.md (§11); company/reports/seguranca.md; company/inbox/ceo/seguranca.md.
- Bloqueio: P0-1/P0-2 aguardam Backend/Frontend; pareceres §8/§9 valem, CA-3 pendente.
- Proximo: reauditar ao receber entrega; testar timing A1 apos correcao.
## 2026-12-24 16:53 - Ciclo 4: /api/health auditado (aprovado, 1 achado BAIXO)
- Feito: leitura app/api/health/route.ts + payload via lib/shared/health (contrato A).
- Evidencia: no-store, sem erro/stack/URL de banco, timeout 2s; ressalva Promise.race nao cancela query e sem rate limit (SELECT 1 barato, pool max 5).
- Arquivos: company/security/AUDIT.md (§12); esta entrada.
- Bloqueio: nenhum. P0-1/P0-2 seguem aguardando Backend (ver ciclo 3).
- Proximo: reauditar P0-1/P0-2 na entrega; CA-3 apos eventos.

## 2026-12-24 16:53 - Ciclo 2: auditoria de backup/restore/migrate
- Feito: leitura scripts/db-backup.mjs, db-restore.mjs, migrate.mjs e company/devops/BACKUP-POLICY.md; adendo §10 no AUDIT.md.
- Evidencia: dump JSON plaintext de todas as tabelas sem criptografia/checksum (db-backup.mjs); restore TRUNCATE CASCADE confiando em identificadores do JSON, so formato===1 (db-restore.mjs); migrate com advisory lock e log generico, sem checksum de migration. Policy confirma ausencia de criptografia; restore testado PASS 2x em 24/12.
- Arquivos: company/security/AUDIT.md (§10); company/inbox/ceo/seguranca.md (B1-B3).
- Bloqueio: nenhum; correcoes sao do DevOps via CEO (scripts/ nao e minha area).
- Proximo: re-auditar P0-1/P0-2 quando entregues; verificar db-helper.mjs/ops-status; CA-3 pos P0-1.

## 2026-12-24 16:53 - Ciclo 1: AUDIT.md criado (primeira auditoria)
- Feito: auditoria completa (auth cliente/admin, sessoes/revogacao, rate limit, IDOR/PII, auditoria/LGPD, segredos/deps) + pareceres P0-1 e P0-2 com condicoes.
- Evidencia: leitura lib/server/{accounts,security,booking,db}.ts, 29 rotas app/api (guardas por rota), migrations 0001/0004/0006-0009, proxy.ts, next.config.ts, /privacidade; npm.cmd audit --json = 0 vulns (169 deps, exit 0); /api/eventos e lib/shared/track.ts inexistentes (P0-1 nao implementado).
- Arquivos: company/security/AUDIT.md (novo); company/inbox/ceo/seguranca.md (tarefas A1-A10 ao CEO).
- Bloqueio: nenhum. Achados viram tarefas Backend/DevOps/CTO via CEO (sem editar features).
- Proximo: re-auditar diffs P0-1/P0-2 ao serem entregues; auditar scripts de backup com DevOps; CA-3 (100 eventos sem PII) apos P0-1.
