# Growth/SEO - Relatório de ciclos
## 2026-12-24T19:57Z - Ciclo GT-FE aceite: checklist curl/grep exato (company/growth) + EXPERIMENTS por entrega (GT-FE-06 ok, tsc exit 2 em diagnóstico FE)
- Feito: reescrito company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md com comando exato por aceite (curl.exe + Select-String/grep + esperado literal: noindex FE-06, sitemap/robots/lastmod FE-03, metadata FE-02, hrefs SSR FE-01, offers/image FE-04, NAP FE-05, track/disparos FE-07 + regressões) p/ o FE usar já e Growth reauditar com a QA; EXPERIMENTS.md atualizado por ticket/entrega. Reauditoria não executada (só após GT-FE entrar). Zero código.
- Evidência: sonda código GT-FE 2/7 {"GT-FE-01":false,"GT-FE-02":false,"GT-FE-03":true,"GT-FE-04":false,"GT-FE-05":false,"GT-FE-06":true,"GT-FE-07":false} grepEventos=0; GT-FE-06 FEITO no código com tsc exit 2 sob diagnóstico do FE (localizado nos arquivos dele=true; tick CEO); alegado FE=["GT-FE-01","GT-FE-02","GT-FE-03","GT-FE-06"]; QA responde=true (só disponibilidade, sem reauditar).
- Arquivos: company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md, company/growth/EXPERIMENTS.md, company/reports/growth.md, company/inbox/ceo/growth.md (nota).
- Bloqueio: GT-FE restantes no FE (+gate tsc dele p/ FE-06); E2E FE-07 depende GT-BE-01; GSC/GBP/openingHours com Pedro (registrado).
- Próximo: FE roda o checklist por ticket; ao GT-FE entrar, reaudito com a QA comando a comando (REVIEWS.md) e fecho baseline E-00 quando BE-01+FE-07 estiverem no ar.

## 2026-12-24T19:56Z - Ciclo GT-FE em execução: checklist executável (company/growth) + EXPERIMENTS por entrega; reauditoria só após GT-FE
- Feito: checklist de aceite executável GT-FE-01..07 gravado em company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md (comandos PowerShell exatos por ticket, preparo $B/ids, passa/falha, regressões, registro de evidência); EXPERIMENTS.md atualizado por ticket/entrega do Frontend. Reauditoria NÃO executada (GT-FE 2/7 no código; ordem CEO). Zero código.
- Evidência: sonda código {"GT-FE-01":false,"GT-FE-02":false,"GT-FE-03":true,"GT-FE-04":false,"GT-FE-05":false,"GT-FE-06":true,"GT-FE-07":false} grepEventos=0 hitsP03UI=0; alegado FE (relatório/inbox)=["GT-FE-01","GT-FE-02","GT-FE-03","GT-FE-06"]; QA 3102 responde=true (sem reauditar); checklist com comandos.
- Arquivos: company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md, company/growth/EXPERIMENTS.md, company/reports/growth.md, company/inbox/ceo/growth.md (nota).
- Bloqueio: entregas restantes do Frontend (GT-FE 2/7); E2E GT-FE-07 depende GT-BE-01; GSC/GBP/openingHours com Pedro (registrado).
- Próximo: cobrar ticket a ticket pelo checklist a cada entrega FE (atualizar EXPERIMENTS); reauditar no HTML servido somente após GT-FE entrar (QA 3102+ estável).

## 2026-12-24T19:56Z - Ciclo sequência CEO: EXPERIMENTS por ticket (FE pós-P0-3 UI; BE-01 pós-Dados-zero) + checklist conferido
- Feito: EXPERIMENTS.md atualizado com a ordem do CEO (GT-FE* na fila do Frontend após UI P0-3; GT-BE-01 liberado após Dados zerar; reauditoria suspensa até GT-FE entrar); checklist GT-FE-01..07 conferido e com nota de sequência (comandos+critérios prontos p/ cobrar). Reauditoria NÃO executada neste ciclo, por ordem. Zero código.
- Evidência: GT-FE no código 1/7 ({"fe06":true,"fe03":false,"fe01":false,"fe02titleFixo":true,"fe04":false,"fe05":false,"fe07":false,"be01":false,"da01":false}); grep eventos=0; UI P0-3 (paidTickets/RETIRADO) hits=0; Dados reconciliação zero=true; inboxes c/GT FE=false BE=false DA=false QA=false; checklist presente=true.
- Arquivos: company/growth/EXPERIMENTS.md, docs/growth/GT-FE-ACCEPTANCE-CHECKLIST.md (sequencing note added), company/reports/growth.md, company/inbox/ceo/growth.md (nota).
- Bloqueio: sequência das áreas (FE: UI P0-3 primeiro; BE-01: condicionado a Dados zerar = true); GSC/GBP/openingHours com Pedro (registrado).
- Próximo: ao término da UI P0-3, cobrar GT-FE-06->03->02->01->04->05->07 pelo checklist; reauditar no HTML servido só após GT-FE entrar (QA 3102+).

## 2026-12-24T19:56Z - Ciclo 3 (CEO): checklist de aceite GT-FE-01..07 + baseline E-00 definida + EXPERIMENTS por ticket
- Feito: criado docs/growth/GT-FE-ACCEPTANCE-CHECKLIST.md (comando de verificação, critério passa/falha e evidência exigida por ticket FE, ordem FE-06->03->02->01->04->05->07 + regressões); baseline E-00 definida em 2 níveis (A validação técnica QA / B comportamental 7d real - só medir com /api/eventos+GT-FE-07 no ar); EXPERIMENTS.md atualizado por ticket. Zero código.
- Evidência: código FE-06=PENDENTE FE-03=PENDENTE FE-01=PENDENTE FE-02fixo=true FE-07=PENDENTE BE-01=PENDENTE DA-01=PENDENTE grepEventos=0; inboxes c/GT FE=false BE=false DA=false QA=false; sonda QA: fora (status=0).
- Arquivos: docs/growth/GT-FE-ACCEPTANCE-CHECKLIST.md, company/growth/EXPERIMENTS.md, company/reports/growth.md, company/inbox/ceo/growth.md (nota).
- Bloqueio: filas FE (pós-tsc) e BE (pós-P0-3); E2E do GT-FE-07 depende do GT-BE-01; GSC/GBP/openingHours com Pedro (registrado, não trava).
- Próximo: cobrar o FE ticket a ticket pelo checklist; executar reauditoria preparada (REVIEWS.md) a cada entrega; abrir baseline Nível B só com evento+cliente no ar.

## 2026-12-24T19:55Z - Ciclo pós-ACK: EXPERIMENTS por ticket + preparo da reauditoria pós-SEO-P0
- Feito: status por ticket mantido em EXPERIMENTS.md (dono, estado de despacho/fila, sonda de código, quem precisa) conforme ACK do CEO (BE após P0-3; FE após tsc verde; DA/QA reconciliação); reauditoria pós-SEO-P0 preparada em REVIEWS.md (sitemap lastmod real, robots Sitemap:, /admin noindex, metadata sessão, Event offers/image + regressões), pronta p/ executar com evidência quando FE entregar e QA publicar 3102+ estável. Zero código.
- Evidência: inboxes dos donos c/ GT: FE=false BE=false DA=false QA=false; ACKs no inbox/ceo: FE=true BE=false DA=false QA=false; código: PENDENTE FE-06, PENDENTE FE-03, PENDENTE BE-01, PENDENTE FE-07, PENDENTE DA-01; QA sonda: fora (status=0).
- Arquivos: company/growth/EXPERIMENTS.md, company/growth/REVIEWS.md, company/reports/growth.md, company/inbox/ceo/growth.md (nota).
- Bloqueio: filas das áreas (BE pós-P0-3, FE pós-tsc) e ambiente estável da QA p/ reauditoria final; GSC/GBP/horário com Pedro (registrado).
- Próximo: executar reauditoria preparada ao sinal de entrega FE + QA 3102+; atualizar status por ticket a cada ACK/entrega.

## 2026-12-24T19:55Z - Ciclo 3 (continuação CEO): tickets por área confirmados/atualizados + sonda QA
- Feito: tickets GT-FE-01..07 (Frontend SEO P0), GT-BE-01 (Backend POST /api/eventos G-01), GT-DA-01/02 (Dados funil) confirmados em company/inbox/ceo/growth.md com status por evidência de código (só PENDENTE vai a despacho); reauditoria ao vivo só com QA 3102+ (sonda em 2026-12-24T19:55Z: UP - hrefs=0 sitemapSessaoLocs=0 adminRobots='null').
- Evidência: grep growth_events|api/eventos|sendBeacon = 0 hits; app/api=["admin\\","auth\\","health\\","minhas-reservas\\","pedidos\\","sessoes\\"] adminApi=["auditoria\\","auth\\","contas\\","pedidos\\","relatorio\\","resumo\\","sessoes\\"] track.ts=MISSING; sitemap c/ sessões=false robots c/ sitemap=false admin noindex=false titleSessãoFixo=true; status: {"GT-FE-01 G-02 SSR links":"PENDENTE","GT-FE-02 G-03 metadata sessão":"PENDENTE (title fixo)","GT-FE-03 G-04 sitemap+robots":"PENDENTE","GT-FE-04 G-05 Event JSON-LD":"PENDENTE","GT-FE-05 G-06 MovieTheater":"PENDENTE (recheck no HTML)","GT-FE-06 G-07 admin noindex":"PENDENTE","GT-FE-07 G-01 cliente track.ts":"PENDENTE","GT-BE-01 POST /api/eventos":"PENDENTE","GT-DA-01 GET /api/admin/funil":"PENDENTE","GT-DA-02 baseline 7d":"PENDENTE (depende GT-FE-07)"}.
- Arquivos: company/inbox/ceo/growth.md (addendum ciclo 3 ou bloco completo), company/reports/growth.md, company/growth/REVIEWS.md (recheck note appended).
- Bloqueio: GSC/Bing/GBP e horário oficial pendem do Pedro (registrado, não trava); reauditoria completa depende da QA republicar 3102+ estável.
- Próximo: CEO despacha PENDENTE; ao entregar, reauditar G-02..G-07 no HTML servido e fechar baseline E-00 (GT-DA-02).

## 2026-12-24T19:54Z - Ciclo 2: reauditoria do HTML servido (QA :3102)
- Feito: GETs read-only no servidor isolado da QA (fetch) - home, sessões, sitemap x2, robots, /admin, /meia-entrada, /entrar, 404, manifest; parecer por evidência em REVIEWS.md. A coleta anterior via curl falhou (status 0) e foi descartada/corrigida nesta entrada.
- Evidência: href /sessao/=0 (sessões API=2); s1='Escolha seus assentos | Meqe Cine' s2='Escolha seus assentos | Meqe Cine'; sitemap locs=4 sessaoLocs=0 estável=true; robots Sitemap:=false; Event home image:false offers:false status:false organizer:false | image:false offers:false status:false organizer:false; MovieTheater=[{"telephone":null,"priceRange":null,"hasImage":false,"hasOpeningHours":false}]; /admin robots='null'; 404=404.
- Arquivos: company/growth/REVIEWS.md, company/reports/growth.md, company/inbox/ceo/growth.md.
- Bloqueio: nenhum para auditoria; openingHours/GSC/GBP seguem com Pedro.
- Próximo: reavaliar após GT-FE-*; baseline E-00 com GT-FE-07/GT-BE-01.
## 2026-12-24T19:53Z - Ciclo 1 (recontratação): tickets por área + reauditoria estática
- Feito: specs G-01/G-02..G-07 viraram tickets GT-FE-01..07, GT-BE-01, GT-DA-01/02 (+GT-QA-01/GT-SEC-01) com dono, arquivos, aceite verificável e ordem; EXPERIMENTS.md ganhou status (E-00 destravado). Nenhum código de produto editado.
- Evidência: app/api = admin/auth/minhas-reservas/pedidos/sessoes (sem rota eventos); grep growth_events|api/eventos|sendBeacon em app/components/lib = 0; app/sitemap.ts síncrono, 4 URLs, lastModified=now; app/robots.ts sem sitemap:; app/admin/page.tsx sem metadata; sessão com title fixo; home sem links SSR para sessão (só poster cards p/ #sessoes + SessionSchedule client fetch); Event da home sem offers/image. Decisão G-01 first-party aprovada 2026-12-23 (EVENT-CONTRACT).
- Arquivos: company/inbox/ceo/growth.md (tickets), company/growth/EXPERIMENTS.md, company/reports/growth.md.
- Bloqueio: reauditoria do HTML servido aguarda servidor isolado da QA - netstat sem listener 3100-3199 em 2026-12-24T19:53Z; QA sem relatório publicado. Pedro: horário oficial, GSC/Bing/GBP.
- Próximo: com despachos do CEO e porta 3102+ da QA publicada, rodar SEO-REVIEW-CHECKLIST no HTML servido e abrir company/growth/REVIEWS.md; cobrar baseline 7d antes de E-01..E-03.


## 2026-12-23T22:30Z - Ciclo 3: reverificação ao vivo
- Feito: rechecagem do HTML servido após a recuperação do servidor de dev; OG e manifest confirmados.
- Evidência: home 200; `href="/sessao/` = 0; "Carregando sessões" presente e `session-btn` ausente (a programação visível vem só do JS, embora `poster-card` SSR exista); `/manifest.webmanifest` 200 `application/manifest+json`; `/opengraph-image` 200 `image/png`.
- Arquivos: `company/growth/AUDIT.md` (nota de reverificação), `company/inbox/ceo/growth.md`
- Bloqueio: nenhum.
- Próximo: acompanhar a aplicação das specs e medir quando G-01 existir.
## 2026-12-23T22:25Z - Ciclo 2: specs de medição e SEO P0
- Feito: specs de G-01 (medição first-party) e G-02..G-07 (SEO P0) prontas para Frontend/Backend/Dados.
- Evidência: contrato de eventos, allowlist sem PII, tabela `cinema_growth_events` e aceites por achado com comandos de verificação.
- Arquivos: `docs/growth/MEASUREMENT-SPEC.md`, `docs/growth/SEO-P0-SPEC.md`, `company/growth/AUDIT.md`, `company/growth/EXPERIMENTS.md`
- Bloqueio: implementação depende do CEO distribuir e de decisões (analytics próprio x Vercel; GSC/GBP do Pedro).
- Próximo: revisar as páginas de sessão quando o Frontend aplicar e reauditar o sitemap.

## 2026-12-23T22:15Z - Ciclo 1: auditoria de SEO, funil e medição
- Feito: auditoria completa (SEO técnico, conteúdo, funil, retenção, medição); nenhum código alterado.
- Evidência: home com 1 h1 e 0 `href="/sessao/` no HTML servido (links só no RSC/JS); `/robots.txt` sem Sitemap; `/sitemap.xml` com 4 URLs e lastmod = agora; `/sessao/.../assentos` com title genérico e description herdada; `/admin` sem noindex; Event da home sem image/offers; zero analytics no código e nenhuma tabela de eventos.
- Arquivos: `company/growth/AUDIT.md`, `company/growth/EXPERIMENTS.md`
- Bloqueio: nenhum; Search Console/Google Business Profile dependem do Pedro.
- Próximo: specs G-01/G-02/G-03 e proposta ao CEO.
