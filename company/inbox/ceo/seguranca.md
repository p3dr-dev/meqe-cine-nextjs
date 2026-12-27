# Inbox do CEO - seguranca

## 2026-12-24 - Ciclo 1: auditoria entregue (ver company/security/AUDIT.md)
Pareceres: P0-1 APROVAR COM CONDICOES (8 condicoes no AUDIT.md §8; decidir 204-always x contrato); P0-2 APROVAR COM CONDICOES (§9: FOR UPDATE, monotono, tetos 2/pedido+6/origem/h, idempotency).
Tarefas propostas (nao editei codigo de features):
- A1 MED Backend: scrypt dummy no login sem usuario (enumeracao por timing).
- A2 MED Backend: SESSION_SECRET separado do CINEMA_ADMIN_TOKEN.
- A3 MED Backend: throttle por conta (falhas) alem do IP; sucesso nao consome cota.
- A4 MED Backend: auditar login admin, exports CSV, settle/cancel/check-in, senha/exclusao proprias; retencao do snapshot pos-LGPD.
- A5 MED Backend/Produto: exclusao admin com pedidos via anonimizacao (hoje 409 seco).
- A6 BAIXO Backend: rate limit em GETs publicos/autenticados sensiveis.
- A7 BAIXO Produto/Backend: senha minima 12 recomendada.
- A8 BAIXO Backend: HSTS includeSubDomains; CSP style unsafe-inline.
- A9 INFO CEO/CTO: bearer admin por operador (nao-repudiacao).
- A10 INFO DevOps: confirmar IP confiavel atras do proxy de deploy.
Evidencia: npm audit 0 vulns; detalhes arquivo:linha no AUDIT.md. Sem bloqueio.
## 2026-12-24 - Ciclo 2 (backup): tarefas ao DevOps via CEO
- B1 MED: criptografar dumps (ou ACL+SHA-256 registrado); hoje JSON plaintext com hashes/PII/nonces.
- B2 MED: restore com allowlist cinema_*, checksum/contagens antes do TRUNCATE, backup pre-restore.
- B3 BAIXO: limite de tamanho no restore; checksum de migrations aplicadas.
Detalhes: AUDIT.md §10. Sem bloqueio.
## 2026-12-24 - Ciclo 3: ciclo 1 ja existia em disco (verificado)
P0-1/P0-2 ainda nao entregues (sem rota/track/migration/renovacao); pareceres AUDIT.md S8/S9 valem. settleOrder ja usa FOR UPDATE screening->pedido (booking.ts:936,944): renovacao deve reusar. Sem bloqueio da Seguranca.
## 2026-12-24 - Fechamento: despacho CEO (AUDIT.md §14 + plano de abuso)
- GT-SEC-01 (G-01 sem PII): PENDENTE/bloqueado - /api/eventos, track.ts e cinema_growth_events INEXISTENTES em 2026-12-24 (grep+migrations ate 0009). Checklist de aceite e parecer (aprovar com condicoes) no AUDIT.md §8/§14. Decisoes p/ CEO: 204-always x 400, balde 60/15min, path normalizado (G01-VALIDATION §7).
- P0-2: parecer AUDIT.md §9 (2 renovacoes/pedido, 6/origem/h, teto starts_at-2h, FOR UPDATE+idempotency) - aguardando Backend.
- QA: executar company/security/ABUSE-TEST-PLAN.md (RL/SR; gates RL-01/07/08, SR-01/02/08/09; MEQE_DEV_LAN=1, porta 3100+).
- Backend: backlog A1-A8 (AUDIT.md §1-7); DevOps: B1-B3 backup (AUDIT.md §10). npm audit = 0 vulns.
## 2026-12-24 - DESPACHO QA + SPEC-S3 + GT-SEC-01 liberado c/ condicoes
- QA (executar apos baseline): company/security/ABUSE-TEST-PLAN.md RL-01..11, SR-01..12, ID-01..09 (gates RL-01/07/08, SR-01/02/08/09, ID-01/02/03/07; MEQE_DEV_LAN=1, porta 3100+).
- SPEC-S3 (parecer tecnico, sem juridico): company/security/SPEC-S3-PARECER.md - aprova desenho sessao+90d->anonimizar, mas HOJE nao ha job (Backend cria antes de publicar numero em /privacidade); adicionar audit-snapshot 24m pseudonimizado + backups/eventos; bloco fiscal 5a depende Financeiro/fundador.
- GT-SEC-01: company/security/GT-SEC-01-PARECER.md LIBERA GT-BE-01 com 10 condicoes (RF-2 rebuild allowlist/path template/sem PII; RF-5 purge 90d na insercao; RL 60/15min proprio). Decisao sua antes de codar: erro semantico 204-always (recomendado) x 400 literal do contrato §11.
## 2026-12-24 - Ciclo 12: tarefas DevOps scripts de dev (AUDIT.md §17)
- D1 MED: dev-app/serve-local padrao bind 127.0.0.1; LAN (0.0.0.0 + MEQE_DEV_LAN) so por flag explicita com aviso (hoje dev-app forca LAN e amplia allowed hosts).
- D2 MED/BAIXO: nao imprimir token admin completo no console (fingerprint ou arquivo local ignorado).
- D3 BAIXO: documentar serve-local production+HTTP LAN x cookie Secure.
- D4 BAIXO: documentar precedencia loadEnvConfig do dev-app; nunca token prod em .env.local.
Positivo registrado: segredo local aleatorio 256b nao persistido + recusa de DB nao-local. GT-BE-01/B1-B3 seguem pendentes de entrega.
## 2026-12-24 - Ciclo 13: carimbos GT-SEC-01 (aprovado c/ ressalvas) e B1-B3 (aceito c/ ressalvas)
- CEO ratificado: '204 sempre' (RF-1) vale como ressalva aceita, nao bloqueio. GT-BE-01 homologado no servidor (8/8 testes executados por mim).
- R1 BAIXO -> Backend: __proto__/constructor/toString passam no validador (probe tsx); corrigir com Object.hasOwn(GROWTH_EVENT_PROPS,name) + teste. Aviso: re-testo apos fix.
- GT-FE-07 (track.ts) ainda nao existe: CA-3/E2E de funil pendentes do Frontend/QA.
- B1-B3 aceitos c/ ressalvas (AUDIT.md §18): cifragem segue decisao CEO/Pedro; MEQE_REQUIRE_CHECKSUM virar padrao apos dumps legados expirarem; migrate checksum e testes de dump-integrity pendentes (DevOps/QA).
## 2026-12-24 - Ciclo 14: homologacao executada (GT-SEC-01 server OK c/ ressalvas; matriz B 9/9 independente)
- GT: suite 8/8 reexecutada por mim; varredura PII em copia do .local-db nao achou tabela/eventos (0010 nao aplicada ali); DNT/61o ao vivo viraram EV-01..03 no ABUSE-TEST-PLAN p/ QA pos-baseline (GT-FE-07 pendente).
- B1-B3: probe independente 9/9 PASS (adulterado diverge; malicioso c/ checksum recalculado barrado na allowlist; legado present=false). Aceites §18 mantidos.
- R1 segue aberto no Backend (Object.hasOwn nao aplicado) - unico item acionavel imediato.
## 2026-12-24 - Ciclo 15: R1 confirmado corrigido; B1-B3 aceite final; suite growth precisa ajuste de asserts (Backend)
- GT-SEC-01: probe pos-fix limpo nos 5 nomes de prototype (Set em growth-events.ts:81). Veredito final no AUDIT.md §20.
- Backend: tests/backend-growth-events.test.ts exit 1 por deepStrictEqual contra props Object.create(null) (:89) - ajustar asserts (spread) p/ suite verde; comportamento do validador aprovado.
- B1-B3: aceite final com ressalvas §18/§20 (criptografia decisao CEO/Pedro; legado/MEQE_REQUIRE_CHECKSUM; migrate checksum + testes dump pendentes).
## 2026-12-24 - Ciclo 16: R1 ACEITO/FECHADO (probe + suite 11/11 reexecutados pela Seguranca)
Fix confirmado em lib/shared/growth-events.ts:50,53,81,87,89. GT-SEC-01 segue aprovado com ressalvas restantes (GT-FE-07/CA-3/E2E FE+QA; EV-01..03 na QA). B1-B3 aceite mantido + evidencia residual conferida: commit 1ad85c4 e reteste isolado do DevOps batem com meu probe 9/9.
## 2026-12-24 - Ciclo 17: vereditos finais GT-SEC-01 (aprovado, sem ressalva de suite) e B1-B3 (aceite fechado)
Suite growth 11/11 reexecutada por mim; probe R1 limpo. Ressalva 204 = decisao CEO aceita. B1-B3 fechado c/ ressalvas de gestao (§22): criptografia A/B/C aguarda CEO/Pedro; MEQE_REQUIRE_CHECKSUM padrao futuro; migrate-checksum/testes dump backlog donos.
## 2026-12-24 - Ciclo 18: CA-3 PASS em runtime (104 eventos, PII=0); anomalia EV-RL ao Backend
- CA-3: varredura nas 104 linhas gravadas = 0 padroes PII / 0 chaves proibidas; adversariais neutralizados; DNT efetivo. GT-SEC-01 aprovado sem ressalva de suite (ressalva 204 aceita).
- EV-RL BAIXO (fail-closed): burst 70 mesmo IP gravou 0 (esperado <=60); Backend investigar quota/store sob burst (growth-events quota antes do body, pool max=1/PGlite).
- QA: repetir EV-01..03 no ambiente pos-baseline p/ verificacao cruzada.
## 2026-12-24 - Ciclo 20: FATIA 1 DESTRAVADA (parecer token) + CA-3 concluido
- Backend: implementar Fatia 1 (fake) sob company/security/RESET-TOKEN-PARECER.md RT-01..RT-12. Decisoes fechadas: fragment+POST, generico 200/400 unico, RL 5+3/15min, 30min/7d, fake proibido em prod. Homologo E1-E7/E9 na entrega.
- CA-3: PASS carimbado (ciclo 18, copia efemera propria, 104 linhas PII=0); EV-RL anomalia segue com Backend; repeticao cruzada EV na janela QA quando abrir.
- Envio real: gated D1 (Fundador) + aprovacao de producao.
## 2026-12-24 - Ciclo 21: EV-RL FECHADO (sem acao ao Backend) + parecer token vigente p/ Fatia 1
- Diagnostico novo: 73 posts mesmo IP -> 60 gravados (quota exata). Anomalia ciclo 18 = bug do meu probe (tupla vs objeto). Cancelar investigacao EV-RL despachada antes.
- CA-3/EV completos (ciclos 18+21). Parecer token RT-01..12 publicado ciclo 20: Backend destravado p/ Fatia 1 (fake) no turno dele.
## 2026-12-24 - Ciclo 23: Fatia 1 HOMOLOGADA c/ ressalvas baixas; EV-RL runtime pos-fix aguarda janela QA
- Fatia 1 aprovada (9/9 reexecutados por mim; RT-01..12 conferidos no codigo). F1-1 BAIXO -> Backend: purge de cinema_auth_token_events (>12m) na emissao.
- EV-RL: suite PGlite 12/12 + tx atomica lida aprovam o fix; HTTP pos-fix nao reexecutado (portas efemeras em contencao nesta janela) - QA repete na janela 3102 dela.
## 2026-12-24 - Ciclo 27: pendencia entropia/TTL do CTO FECHADA por probe executado
Probe 1000 amostras: 256 bits randomBytes, base64url 43ch, sha256 confere, TTLs 30min/7d exatos (lib/shared/auth-tokens.ts). Veredito Fatia 1 por item no AUDIT.md §31: APROVADO, sem acionaveis (resta F1-3 E2E Fatia 2/QA).
## 2026-12-24 - Ciclo 28: Fatia 2 homologada c/ ressalva BAIXA F2-1
- F2-1 -> Frontend: adicionar metadata referrer:'no-referrer' em app/redefinir/page.tsx e app/verificar-email/page.tsx (RT-02 defesa em profundidade). Resto aprovado (fragmento, single-fire verify, generico identico, noindex).
- F1-3: E2E HTTP telas+fake na janela QA pos-baseline.
## 2026-12-24 - Ciclo 30: Fatia 2 re-check - F2-1 aberto, F2-2 selo nao exibido (Frontend)
- Probe entropia/TTL do CTO: ja integral no AUDIT.md §31 (ciclo 27), nada a republicar.
- F2-1 BAIXO: meta referrer no-referrer ainda ausente nas paginas de token.
- F2-2 BAIXO: selo e-mail verificado nao exibido em /conta (email_verified_at existe no servidor, nenhuma tela le). Sem risco; escopo Fatia 2/D5.
## 2026-12-24 - Ciclo 31: F2-1 FECHADO (referrer no-referrer nas 3 paginas)
Restam: F2-2 selo /conta nao exibido (Frontend) e F1-3 E2E HTTP telas+fake (QA pos-baseline, fake legivel em dev via Backend).
## 2026-12-24 - Ciclo 33: cruzamento E2E c/ QA (ponteiro outbox) + F2-2 detalhado
- QA: nao ha rota fake (por desenho RT-10); o token legivel em dev esta no outbox JSONL do servidor dela (.local-db/fake-email-outbox.jsonl ou MEQE_FAKE_EMAIL_OUTBOX) - resetUrl com #t= so nesse arquivo local. Meu E2E API+fake 11/11 (ciclo 32, efemero proprio) e a prova de runtime; o browser E2E dela e a verificacao cruzada.
- F2-2: Backend expoe email_verified_at no usuario do /me e Frontend exibe o selo em /conta (hoje o campo nem chega ao cliente).
## 2026-12-27 - Ciclo 34: F2-2 FECHADO (homologado); cruzamento QA aguarda fechamento dela
- F2-2: /me expoe emailVerifiedAt (mapper ISO/null) + selo em AccountPanel:243-247. Suites conta+reset 12/12 reexecutadas por mim.
- QA: janela invertida anunciada 25/12; meu E2E 11/11 (ciclo 32) segue a prova de runtime ate ela publicar JANELA FECHADA/resultados - sem duplicar runtime.
