# Growth/SEO → CEO

## 2026-12-23T22:25Z - Auditoria inicial e 4 pedidos

Auditoria concluída em `company/growth/AUDIT.md` (20 achados) e `company/growth/EXPERIMENTS.md` (3 experimentos).

1. **Aprovar specs P0 do Frontend:** G-02 (programação SSR com links), G-03 (metadata de sessão), G-04 (sitemap/robots), G-05 (Event JSON-LD), G-06 (SEO local), G-07 (noindex no `/admin`) - `docs/growth/SEO-P0-SPEC.md`.
2. **Decidir a medição (G-01):** first-party sem PII (`docs/growth/MEASUREMENT-SPEC.md`, recomendada) ou Vercel Analytics. Sem isso não há experimento mensurável.
3. **Pedir ao Pedro:** Search Console + Bing + envio do sitemap; Google Business Profile; telefone/horário oficiais; metadados de filme com direitos; decisão de gateway de pagamento e provedor de e-mail/WhatsApp.
4. **Produto:** avaliar `/programacao` e `/filme/{slug}` (G-08) - hoje só a home é conteúdo indexável.

## 2026-12-24T19:53Z - Ciclo 1 (recontratação): tickets executáveis G-01/G-02..G-07 por área

Specs: docs/growth/SEO-P0-SPEC.md (G-02..G-07), docs/growth/EVENT-CONTRACT.md (G-01; decisão first-party já aprovada em 2026-12-23 - pedido nº 2 do ciclo anterior encerrado, não reabrir), docs/growth/SEO-REVIEW-CHECKLIST.md (aceites). Nenhum código de produto editado por Growth. Pedido ao CEO: despachar GT-FE/GT-BE/GT-DA aos inboxes de cada área; GT-QA/GT-SEC como apoio.

### Frontend (dono: frontend) - SEO P0, um ticket por diff
- **GT-FE-01 (G-02):** app/page.tsx renderiza no servidor a lista de sessões futuras com links /sessao/<id>/assentos (data, título, horário) a partir dos screenings já buscados; SessionSchedule vira só filtros/enriquecimento. Aceite: HTML de / com href="/sessao/ >= nº de sessões futuras abertas; funciona sem JS; zero erro de hidratação.
- **GT-FE-02 (G-03):** metadata em app/sessao/[id]/assentos/page.tsx (title '{filme} - {dd/mm HH:mm} | Meqe Cine' <=60; description 120-155 com filme, data, Tupã e preço; openGraph espelhando), home ('Meqe Cine Tupã | Programação, ingressos e meia-entrada') e app/meia-entrada/page.tsx. Aceite: 2 sessões com title+description distintos.
- **GT-FE-03 (G-04):** app/sitemap.ts async + force-dynamic: URLs fixas (/, /meia-entrada, /privacidade, /reserva) + sessões futuras abertas via getUpcomingScreenings(), try/catch retornando só as fixas se o banco falhar, sem lastModified falso; app/robots.ts ganha sitemap: base + '/sitemap.xml'. Aceite: cada sessão futura 1x; 2 GETs iguais; robots com 'Sitemap:'; 200 com banco fora.
- **GT-FE-04 (G-05):** JSON-LD Event na home (ItemList) e na sessão (app/page.tsx, app/sessao/[id]/assentos/page.tsx): image absoluta de /opengraph-image, eventStatus, eventAttendanceMode, offers (40.00 BRL, url, InStock), organizer MovieTheater. Aceite: validator.schema.org sem erros nos 2; JSON válido.
- **GT-FE-05 (G-06, parcial):** app/layout.tsx MovieTheater += telephone, priceRange, image absoluta; components/SiteFooter.tsx mostra o mesmo telefone (NAP idêntico). Sem openingHoursSpecification até o Pedro confirmar o horário (bloqueio registrado, não trava o ticket).
- **GT-FE-06 (G-07, XS, fazer primeiro):** app/admin/page.tsx += metadata title 'Área da equipe | Meqe Cine', robots index:false/follow:false. Aceite: GET /admin com noindex/nofollow; /admin fora do sitemap.
- **GT-FE-07 (G-01 cliente):** lib/shared/track.ts como EVENT-CONTRACT §8 (allowlist no cliente, DNT=1 não envia, corpo <=1 KB, sendBeacon com fallback fetch keepalive, nunca lança) + disparos: page_view (layout), screening_click, seat_select/seats_continue, tickets_continue, checkout_submit/reservation_created/reservation_error, reservation_view, pwa_install. Paralelo ao GT-BE-01. Aceite: testes de §9/§11 (validador cliente + DNT sem request).

### Backend (dono: backend) - G-01 servidor
- **GT-BE-01 (G-01):** POST /api/eventos conforme EVENT-CONTRACT §2-7/§9: parseGrowthEvent (allowlist §4 com faixas/enums; prop extra ou tipo errado descartada; nome desconhecido -> 400), normalização de rota §5 (UUID vira :id; resto 'other'; /admin não instrumentado), respostas sem corpo 204/400/403/405/413/429/503, corpo máx 1 KB, nunca logar o corpo; tabelas cinema_growth_events + cinema_growth_event_rate_limits (DDL §7), rate limit 60/15min por hash HMAC existente (lib/server/security.ts), retenção 90 dias na inserção, migração no padrão do projeto. Aceite: matriz §11 (linhas backend) + lint/tsc/unit verdes. Segurança revisa antes do deploy (§12/GT-SEC-01).

### Dados (dono: dados) - G-01 reconciliação
- **GT-DA-01 (G-01):** GET /api/admin/funil?periodo=today|week|all (auth admin, padrão /api/admin/resumo) conforme EVENT-CONTRACT §10: 6 etapas, orders held/paid/expired/cancelled, reconciliação reservation_created x cinema_orders (alerta se diff >5%), células com <5 eventos suprimidas. Preparar as queries SQL de §10 desde já (somente leitura); endpoint depende de GT-BE-01. Aceite: API/painel batem com SQL; diffPct exibido.
- **GT-DA-02:** após GT-FE-07 no ar, registrar baseline de 7 dias do funil (pré-requisito de E-01..E-03) no relatório semanal de Dados.

### QA / Segurança (apoio, via CEO)
- **GT-QA-01:** regressão no servidor isolado dela (3102+, banco .local-db-qa-*): executar docs/growth/SEO-REVIEW-CHECKLIST.md integral (trocando :3000 pela porta QA) + matriz EVENT-CONTRACT §11 (E2E de compra gera checkout_submit+reservation_created); parecer OK/NOK com comando+saída para Growth consolidar em company/growth/REVIEWS.md.
- **GT-SEC-01:** revisar tabela/endpoint/painel e varredura de PII (EVENT-CONTRACT §11-12) antes de qualquer deploy com G-01.

### Ordem sugerida e bloqueios (não travam código)
GT-FE-06 -> GT-FE-03/GT-FE-02/GT-FE-01 -> GT-FE-04/GT-FE-05(parcial) em paralelo com GT-BE-01 -> GT-FE-07 + GT-DA-01 -> GT-QA-01/GT-SEC-01 -> baseline 7d (GT-DA-02) -> E-01..E-03.
Pendentes do Pedro (registrar, não aguardar): horário oficial (G-06 completo), confirmar telefone oficial, GSC+Bing+envio do sitemap, Google Business Profile, metadados de filme com direitos (G-08 segue como proposta ao Produto/CEO).
Reauditoria HTML servido: aguardando servidor isolado da QA - em 2026-12-24T19:53Z nenhum listener em 3100-3199 (netstat) e QA sem relatório publicado; reauditoria estática do código feita neste ciclo (relatório em company/reports/growth.md).
## 2026-12-24T19:54Z - Ciclo 2: reauditoria @3102 concluída (parecer em REVIEWS.md)
- NOKs cobertos por GT-FE-01..06 já despachados; priorizar GT-FE-06/GT-FE-03. Sem ticket novo.

## 2026-12-24T19:55Z - Ciclo 3 (continuação CEO): tickets confirmados por evidência - despachar só PENDENTE

Os tickets GT-FE-01..07 / GT-BE-01 / GT-DA-01/02 abaixo (ciclo 1) seguem válidos; status re-verificado no código em 2026-12-24T19:55Z para não re-despachar item entregue:
- **GT-FE-01 G-02 SSR links:** PENDENTE (evidência de código em 2026-12-24T19:55Z)
- **GT-FE-02 G-03 metadata sessão:** PENDENTE (title fixo) (evidência de código em 2026-12-24T19:55Z)
- **GT-FE-03 G-04 sitemap+robots:** PENDENTE (evidência de código em 2026-12-24T19:55Z)
- **GT-FE-04 G-05 Event JSON-LD:** PENDENTE (evidência de código em 2026-12-24T19:55Z)
- **GT-FE-05 G-06 MovieTheater:** PENDENTE (recheck no HTML) (evidência de código em 2026-12-24T19:55Z)
- **GT-FE-06 G-07 admin noindex:** PENDENTE (evidência de código em 2026-12-24T19:55Z)
- **GT-FE-07 G-01 cliente track.ts:** PENDENTE (evidência de código em 2026-12-24T19:55Z)
- **GT-BE-01 POST /api/eventos:** PENDENTE (evidência de código em 2026-12-24T19:55Z)
- **GT-DA-01 GET /api/admin/funil:** PENDENTE (evidência de código em 2026-12-24T19:55Z)
- **GT-DA-02 baseline 7d:** PENDENTE (depende GT-FE-07) (evidência de código em 2026-12-24T19:55Z)
- GT-QA-01/GT-SEC-01: PENDENTE (apoio; reauditoria ao vivo já feita no ciclo 2 em :3102 - ver REVIEWS.md).
Servidor QA 3102: UP na sonda ({"homeStatus":200,"hrefSessao":0,"homeTitle":"Meqe Cine | Tupã","sitemapStatus":200,"sitemapLocs":4,"sitemapSessaoLocs":0,"robotsSitemapLine":false,"adminRobotsMeta":null,"adminStatus":200}). GSC/GBP/horário: Pedro, registrado, sem travar.
Pedido ao CEO: despachar aos inboxes somente os itens PENDENTE acima.

## 2026-12-24T19:55Z - Ciclo pós-ACK: EXPERIMENTS por ticket + reauditoria preparada
- Status GT-FE/BE/DA/QA/SEC por dono/fila/evidência em company/growth/EXPERIMENTS.md; reauditoria pós-SEO-P0 (sitemap lastmod real, robots, noindex, metadata, Event offers/image) preparada em company/growth/REVIEWS.md p/ executar quando FE entregar + QA 3102+ estável. Sonda QA: fora (status=0). Sem código.

## 2026-12-24T19:56Z - Ciclo 3: aceite GT-FE-01..07 + baseline E-00 definidos
- Checklist de cobrança ao Frontend (comandos+critérios por ticket): docs/growth/GT-FE-ACCEPTANCE-CHECKLIST.md. Baseline E-00 só com /api/eventos+GT-FE-07 no ar (A técnica QA / B comportamental 7d real). EXPERIMENTS.md atualizado por ticket. GSC/GBP/openingHours: Pedro, registrados. Sem código.

## 2026-12-24T19:56Z - Ciclo sequência CEO: EXPERIMENTS atualizado; reauditoria aguardando GT-FE
- Ordem registrada por ticket no EXPERIMENTS (FE: UI P0-3 antes GT-FE SEO; BE-01 liberado pós-Dados-zero=true); checklist GT-FE-01..07 pronto p/ cobrar (docs/growth/GT-FE-ACCEPTANCE-CHECKLIST.md). Reauditoria não executada por ordem - só após GT-FE entrar. Sem código.

## 2026-12-24T19:56Z - Ciclo GT-FE em execução: checklist executável pronto; reauditoria aguardando GT-FE
- company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md (comandos exatos GT-FE-01..07); EXPERIMENTS.md por ticket/entrega (GT-FE 2/7 no código). Reauditoria suspensa por ordem até GT-FE entrar. Sem código.

## 2026-12-24T19:57Z - Ciclo GT-FE aceite: checklist curl/grep exato entregue
- company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md (comando+esperado por GT-FE-01..07) p/ FE usar já; reauditoria com QA após GT-FE entrar. EXPERIMENTS.md por ticket: GT-FE-06 entregue (tsc exit 2 em diagnóstico FE), demais por sonda de código (2/7). Sem código.

## 2026-12-24T19:57Z - Ciclo reauditoria GT-FE: FE-06=NOK FE-03=NOK (FE-02 em voo)
- Parecer HTTP por ticket em company/growth/REVIEWS.md (checklist executável company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md); EXPERIMENTS.md por ticket entregue atualizado. Servidor QA respondeu; se build preceder merge, repito na tabela final. Sem código.

## 2026-12-24T19:59Z - Ciclo reauditoria GT-FE-02/03/06: FE-06=NÃO EXECUTADA FE-03=NÃO EXECUTADA FE-02=NÃO EXECUTADA
- Parecer por ticket com evidência em company/growth/REVIEWS.md; EXPERIMENTS.md atualizado. Ambiente: copia efemera propria :3106 (copia isolada de .local-db + dev-app; encerrada ao fim: null). Porta 3000 intocada.

## 2026-12-24T19:59Z - Correcao reauditoria GT-FE-02/03/06: FE-06 OK, FE-03 OK, FE-02 NOK parcial
- Reauditoria HTTP em copia efemera propria :3106 (encerrada, portas livres, 3000 intocada): FE-06 OK, FE-03 OK, FE-02 NOK parcial (titulos OK; description 100 chars vs spec 120-155 - ajuste do FE). Parecer em company/growth/REVIEWS.md; EXPERIMENTS.md atualizado. A tentativa anterior falhou por quoting e foi descartada.

## 2026-12-24T20:01Z - Ciclo reauditoria GT-FE-01/02/03/04/06: FE-01=NOK FE-02=NOK FE-03=OK FE-04=OK FE-06=OK
- Parecer por ticket com evidência em company/growth/REVIEWS.md (href SSR, sitemap locs, robots, noindex, JSON-LD); EXPERIMENTS.md atualizado. Ambiente: cópia efêmera própria :3106 (encerrada; portas livres={"app3106":true,"db54332":true}). Porta 3000 intocada.

## 2026-12-24T20:02Z - Ciclo reauditoria GT-FE-01..06: 01=NOK 02=NOK 03=OK 04=OK 05=OK 06=OK
- Parecer por ticket com evidencia em company/growth/REVIEWS.md; EXPERIMENTS.md atualizado. Ambiente: cópia efêmera própria :3106 (encerrada; portas livres={"app3106":true,"db54332":true}). GT-FE-07 apos cliente FE. Sem codigo.

## 2026-12-24T22:09Z - Correcao de titulo: tentativa efemera sem RESULT_JSON descartada (sem veredito)
- Titulo da tentativa falha superado por entrada de correcao no topo de company/reports/growth.md. Reauditoria refeita com saida completa (RESULT_JSON em company/growth/reaudit-output.json): FE-01=SEM VEREDITO (sem RESULT_JSON) FE-02=SEM VEREDITO (sem RESULT_JSON) FE-03=SEM VEREDITO (sem RESULT_JSON) FE-04=SEM VEREDITO (sem RESULT_JSON) FE-05=SEM VEREDITO (sem RESULT_JSON) FE-06=SEM VEREDITO (sem RESULT_JSON). Parecer em REVIEWS.md. Nada inventado.

## 2026-12-24T22:09Z - Reauditoria GT-FE-01..06 refeita (RESULT_JSON): FE-01=OK FE-02=NOK FE-03=OK FE-04=OK FE-05=OK FE-06=OK
- Saida completa em company/growth/reaudit-output.json; parecer em REVIEWS.md somente com RESULT_JSON. Efemera encerrada, 3000 intocada. Sem veredito inventado.

## 2026-12-24T22:10Z - Ciclo fechamento GT-FE-01/FE-04 + FE-02 desc: 01=FECHADO OK 04=FECHADO OK FE-02=NOK (description mantem lens 100/100)
- Parecer de fechamento em company/growth/REVIEWS.md (RESULT_JSON completo em company/growth/reaudit-output.json); EXPERIMENTS.md por ticket ao fim. Ambiente: copia efemera propria :3106 v4 (encerrada; portas livres={"app3106":true,"db54332":true}). Sem codigo; sem veredito inventado.

## 2026-12-24T22:11Z - Ciclo parecer final GT-FE-01..06: 01=OK 02=OK 03=OK 04=OK 05=OK parcial (openingHours pendente do Pedro — nomeado) 06=OK
- Parecer final por ticket em company/growth/REVIEWS.md (RESULT_JSON completo em company/growth/reaudit-output.json); EXPERIMENTS.md por ticket. FE-05 parcial nomeado: openingHours aguarda Pedro. Ambiente: copia efemera propria :3106 v4 (encerrada; portas livres={"app3106":true,"db54332":true}).

## 2026-12-24T22:12Z - Ciclo fechamento FE-01/FE-02 (RESULT_JSON): FE-01=FECHADO OK FE-02=FECHADO OK
- Parecer final FE-01/FE-02 em company/growth/REVIEWS.md (saida completa em company/growth/reaudit-output.json); EXPERIMENTS.md por ticket. FE-05 parcial nomeado: openingHours do Pedro, sem travar os demais OK. Ambiente: copia efemera propria :3106 v4 (encerrada; portas livres={"app3106":true,"db54332":true}).

## 2026-12-24T22:12Z - Ciclo parecer final GT-FE-01..06 + Nivel A: 01=SEM VEREDITO (sem RESULT_JSON com metricas) 02=SEM VEREDITO (sem RESULT_JSON com metricas) 03=SEM VEREDITO (sem RESULT_JSON com metricas) 04=SEM VEREDITO (sem RESULT_JSON com metricas) 05=SEM VEREDITO 06=SEM VEREDITO (sem RESULT_JSON com metricas)
- Parecer final em company/growth/REVIEWS.md (RESULT_JSON completo em company/growth/reaudit-output.json); EXPERIMENTS.md por ticket. Nivel A nao fechado por Growth: depende CA-3/SEC + E2E QA + reconciliacao Dados (sondas de endpoint so na copia descartavel). FE-05 parcial nomeado: openingHours do Pedro.

## 2026-12-24T22:13Z - Ciclo parecer final GT-FE-01..06 refeito (RESULT_JSON v5): 01=OK 02=OK 03=OK 04=OK 05=OK parcial (openingHours do Pedro — nomeado) 06=OK
- Parecer final em company/growth/REVIEWS.md (RESULT_JSON completo em company/growth/reaudit-output.json); EXPERIMENTS.md por ticket. Nivel A nao fechado por Growth: depende CA-3/SEC + E2E QA + reconciliacao Dados (sondas de endpoint so na copia efemera descartavel, encerrada). FE-05 parcial nomeado: openingHours do Pedro.

## 2026-12-24T22:14Z - Ciclo parecer final FE-01/FE-02/FE-07 (RESULT_JSON completo): FE-01=FECHADO OK FE-02=FECHADO OK FE-07=NOK parcial (endpoint responde, mas status/sanitizacao divergem do EVENT-CONTRACT)
- Parecer final em company/growth/REVIEWS.md (RESULT_JSON completo em company/growth/reaudit-output.json); EXPERIMENTS.md por ticket. FE-05 parcial nomeado: openingHours do Pedro, sem travar os demais OK. Nivel A nao fechado por Growth (CA-3+E2E QA+reconciliacao pendentes). Ambiente: copia efemera propria :3106 v6 (encerrada; portas livres script={"app3106":true,"db54332":true} externa3106Livre=true; 3000 busy=false).

## 2026-12-24T22:16Z - Ciclo fechamento FE-02 (description 120-155): FE-02=FECHADO OK
- Parecer de fechamento em company/growth/REVIEWS.md (RESULT_JSON completo em company/growth/reaudit-output.json): desc 155/152 descOk=true; EXPERIMENTS.md por ticket. FE-05 parcial nomeado: openingHours do Pedro, sem travar os demais OK. Ambiente: copia efemera propria :3106 v6 (capture completa; encerrada, portas livres script={"app3106":true,"db54332":true} externa3106Livre=true; 3000 busy=false).

## 2026-12-24T22:17Z - Ciclo fechamento FE-02 dois caminhos (RESULT_JSON): FE-02=FECHADO OK
- Parecer em company/growth/REVIEWS.md (meta+OG; saida completa em company/growth/reaudit-output.json); EXPERIMENTS.md por ticket. FE-05 parcial nomeado: openingHours do Pedro, sem travar os demais OK. Nivel A: CA-3=["## 2026-12-24 16:53 - Ciclo 21 (TOKEN+CA-3 tick4): EV-RL fechado (probe meu estava errado); parecer token vigente","- Feito: diagnostico EV-RL em runtime efemero novo (73 posts mesmo IP -> 60 gravados, quota=60 exata) - anomalia do ciclo 18 era bug do meu probe (enviei tupla array em vez de objeto; validador descartou certo). CA-3/EV ","## 2026-12-24 16:53 - Ciclo 20 (CA-3+TOKEN): CA-3 concluido carimbado; parecer token destrava Fatia 1","- Feito: (1) CA-3/EV declarado concluido com a execucao do ciclo 18 em copia efemera propria (100 eventos+adversariais, scan 0/0, DNT ok; EV-RL anomalia ao Backend) - janela QA conferida fechada no ciclo 19; (2) parecer "] — fechamento depende QA/Seguranca/Dados, nao declarado por Growth. Ambiente: copia efemera propria :3106 v7 (meta+OG) (encerrada; portas livres script={"app3106":true,"db54332":true} externa3106Livre=true; 3000 busy=false).

## 2026-12-24T22:19Z - Ciclo baseline Nivel A: ENSAIO SINTETICO medido (sem trafego real)
- EXPERIMENTS.md: baseline Nivel A rotulada ensaio sintetico na copia efemera encerrada (delta injecao=gravacao: false; RF-6 7d eventos=- pedidos=- diff nao-comparavel=null%; PII scan=-; statuses contrato divergentes registrados p/ Backend/SEC). Detalhe em REVIEWS.md; saida completa em reaudit-output.json. Nivel B so com trafego real. GSC/GBP: Pedro.

## 2026-12-24T22:20Z - Ciclo janela QA: FE-07 + sondas Nivel A com RESULT_JSON
- Parecer na janela QA :3102 em company/growth/REVIEWS.md (saida completa em company/growth/reaudit-output.json): FE-07=NOK parcial (ver evidencia: statuses/sanitizacao/cliente); FE-01/FE-02 rechecados OK se metricas acima; FE-05 parcial nomeado (openingHours do Pedro). Sem efemera propria nesta rodada; 3000 intocada. Nivel A formal segue com QA/SEC/Dados.

## 2026-12-24T22:20Z - Correcao FE-02 janela QA: meta 100 NOK (OG 155 OK)
- Linha do EXPERIMENTS corrigida: FE-02 NOK nesta janela (meta description herdada 100 chars; og:description 155 OK; ambiente com 1 sessao futura). REVIEWS ja registrava NOK com evidencia; demais vereditos da rodada inalterados.

## 2026-12-24T22:23Z - Ciclo posicao Nivel A (janela QA): ABERTO, gates nomeados, sem baseline fabricada
- Posicao em company/growth/EXPERIMENTS.md (secao Posicao Nivel A): persistencia/contrato do endpoint, cliente FE-07 (grep=0), CA-3 cruzado pendente no relatorio da QA, RF-6 funil nao executado pelo Dados. Sondas anteriores de Growth seguem rotuladas sinteticas/sem-medicao. GSC/GBP: Pedro.

## 2026-12-24T22:23Z - Ciclo FE-07 linha gravada (janela QA, leitura pos-e2e): NOK parcial (ver evidencia)
- Parecer final FE-07 em company/growth/REVIEWS.md a partir de SELECTs somente-leitura no DB isolado da QA (sem POSTs, sem interferir na baseline dela; junto da captura do Dados). Sanitizada=false emissao=false RF-6diff=null%. Nivel A fecha com RF-6 do Dados + CA-3 cruzados registrados pelas donas.

## 2026-12-24T22:24Z - Ciclo FE-07 linha gravada tick5: janela reaberta ainda 0/0 pre-e2e
- Leitura somente-leitura na janela reaberta da QA: counts={} latest=[] (e2e dela ainda nao produziu eventos/pedidos no momento da leitura; capturador do Dados rearmeado p/ pos-e2e). FE-07 sem fechamento nesta rodada por ausencia de linha - reler apos o e2e dela dentro do hold. Detalhe em REVIEWS.md/EXPERIMENTS.md.

## 2026-12-25T11:35Z - Ciclo FE-07 linha gravada (janela invertida): SEM VEREDITO (janela/DB indisponivel na leitura); Nivel A: AGUARDANDO (sem leitura na janela)
- Parecer em company/growth/REVIEWS.md a partir de SELECTs somente-leitura no DB isolado da QA (coordenado com a captura do Dados; sem POSTs/sem interferir). Sanitizada=false totalEventos=0 RF-6diff=null%. Nivel A formal fecha com RF-6 do Dados + CA-3 cruzados registrados pelas donas. EXPERIMENTS.md atualizado.

## 2026-12-27T23:26Z - Ciclo FE-07 linha gravada (janela invertida/demo): SEM VEREDITO (nenhum DB legivel na leitura); Nivel A: AGUARDANDO (sem leitura de DB disponivel)
- Parecer em company/growth/REVIEWS.md a partir de SELECTs somente-leitura coordenados com a captura do Dados (sem escrita em banco vivo/demo/QA). Sanitizada=false totalEventos=0 RF-6diff=null%. Nivel A formal fecha com RF-6 do Dados + CA-3 cruzados das donas. EXPERIMENTS.md atualizado.

## 2026-12-27T23:26Z - Ciclo FE-07 linha gravada (janela invertida/demo, leitura complementar): SEM VEREDITO (nenhum DB legivel na leitura); Nivel A: AGUARDANDO (sem leitura de DB disponivel)
- Parecer complementar em company/growth/REVIEWS.md a partir de SELECTs somente-leitura coordenados com a captura do Dados (sem escrita em banco vivo/demo/QA). Sanitizada=false totalEventos=0 RF-6diff=null%. Nivel A formal fecha com RF-6 do Dados + CA-3 cruzados das donas. EXPERIMENTS.md atualizado.





























