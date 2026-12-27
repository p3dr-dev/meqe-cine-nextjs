# Revisões SEO P0 (G-02..G-07) - parecer Growth

- **Data:** 2026-12-24T19:54Z - **Servidor:** http://localhost:3102 (isolado da QA, somente GETs read-only via fetch).
- **Sessões:** 27-12-2026-20h00, 02-02-2027-16h54 (API total: 2).

| Item | Parecer | Evidência |
|---|---|---|
| G-02 SSR links | NOK | href="/sessao/ na home = 0; sessões na API = 2 |
| G-03 metadata | NOK | s1='Escolha seus assentos | Meqe Cine' (desc 100); s2='Escolha seus assentos | Meqe Cine' (desc 100); home='Meqe Cine | Tupã'; meia='Meia-entrada | Meqe Cine' |
| G-04 sitemap/robots | NOK | status=200 locs=4 sessaoLocs=0 estável=true lastmods=["<lastmod>2026-12-24T16:08:32.126Z</lastmod>","<lastmod>2026-12-24T16:08:32.126Z</lastmod>","<lastmod>2026-12-24T16:08:32.126Z</lastmod>"]; robots status=200 Sitemap:=false |
| G-05 JSON-LD Event | NOK | home blocos válidos 2/2: image:false offers:false status:false organizer:false | image:false offers:false status:false organizer:false; sessão: image:false offers:true status:true organizer:false |
| G-06 SEO local | NOK | MovieTheater=[{"telephone":null,"priceRange":null,"hasImage":false,"hasOpeningHours":false}]; telefone no HTML=false (openingHours pendente do Pedro) |
| G-07 /admin noindex | NOK | meta robots='null' title='Meqe Cine | Tupã' |

## Regressões
- home status=200 canonical='http://localhost:3102'; sessão status=200; /entrar robots='noindex, nofollow'; /pagina-que-nao-existe=404; manifest=200 'application/manifest+json'.

## Conclusão
Vereditos acima; NOKs cobertos por GT-FE-01..06 em company/inbox/ceo/growth.md. Não testado ao vivo: sitemap com banco fora (revisar try/catch no GT-FE-03).

## Re-checagem 2026-12-24T19:55Z (sonda 3102)
- home status=200 hrefsSessao=0 title='Meqe Cine | Tupã'; sitemap locs=4 sessaoLocs=0; robots Sitemap:=false; /admin robots='null'. Comparar com parecer do ciclo 2; NOKs persistem até GT-FE-* entregar (status de código no relatório de Growth).

## Preparo — reauditoria pós-SEO-P0 (2026-12-24T19:55Z)

Pré-condição: Frontend entregou GT-FE-01..06 e a QA publicou ambiente isolado estável em 3102+ (confirmar porta no relatório da QA; sonda atual: fora (status=0)). Método: GETs read-only; preferir fetch/Invoke-WebRequest (curl via cmd quebrou quoting em 2026-12-24). Base: $B='http://127.0.0.1:3102' (trocar porta se QA publicar outra).

1. **Ids:** (Invoke-RestMethod "$B/api/sessoes").screenings | Select-Object -First 2 id
2. **G-02:** h=(Invoke-WebRequest "$B/" -UseBasicParsing).Content; ([regex]::Matches(h,'href="/sessao/')).Count >= nº sessões futuras; conferir sem-JS e console sem erro hidratação.
3. **G-04 sitemap:** $s1=GET /sitemap.xml; $s2=GET /sitemap.xml; cada sessão futura 1x em <loc>; lastmod estável entre leituras espaçadas ou ausente (nunca o instante); GET /robots.txt contém 'Sitemap:'; (código try/catch p/ 200 com banco fora).
4. **G-07:** ((Invoke-WebRequest "$B/admin" -UseBasicParsing).Content) -match 'name="robots" content="noindex'; /admin fora do sitemap.
5. **G-03:** p/ os 2 ids: <title> e meta description distintos; title <=60 com filme+data/hora; description 120-155 com Tupã+preço; home/meia-entrada atualizadas.
6. **G-05:** extrair JSON-LD (home+sessão), ConvertFrom-Json sem erros; Event com image absoluta, offers {price 40.00, BRL, url, InStock}, eventStatus, eventAttendanceMode, organizer; validar em validator.schema.org.
7. **G-06:** MovieTheater com telephone/priceRange/image e telefone idêntico no rodapé; openingHoursSpecification só se Pedro confirmou horário.
8. **Regressões:** /entrar /conta /reserva/{id} /sessao/{id}/ingressos /sessao/{id}/checkout noindex; canonical 200 home+sessões; /pagina-que-nao-existe=404; manifest 200; lint/test do FE verdes.

Veredito por item: OK/NOK com comando+saída colados nesta seção datada; NOK devolve ao Frontend via CEO citando GT-FE-xx. Última sonda (pré-entrega): fora (status=0) - mudou vs ciclo 2: false.

## Reauditoria GT-FE 2026-12-24T19:57Z (HTTP, checklist executável)
- Ambiente: http://127.0.0.1:3102 (QA; tabela final no relatório da QA = true). Atenção: build servido pode ser anterior ao merge FE — veredito vale p/ o HTML servido nesta data/hora.
| Ticket | Parecer | Evidência (comando → saída) |
|---|---|---|
| GT-FE-06 /admin noindex | NOK | GET /admin status=200 meta robots='null' title='Meqe Cine | Tupã' |
| GT-FE-03 sitemap+robots | NOK | GET /sitemap.xml status=200 locs=4 únicos=4 sessaoLocs=0 idsNaSitemap=0/1 lastmods=4 amostra=["2026-12-24T19:54:44.230Z","2026-12-24T19:54:44.230Z","2026-12-24T19:54:44.230Z"] minAgeSec=181 estável2fetch=true lastmodOk=true; robots Sitemap:=false |
| GT-FE-02 metadata | EM VOO (observação) | s1 title='Escolha seus assentos | Meqe Cine' descLen=100; s2 title='null' descLen=null — reauditar quando aterrissar |

Código: {"fe06":true,"fe03async":true,"fe03forceDyn":true,"fe03upcoming":true,"fe03robots":true,"fe01":false,"fe02fixo":true,"fe04":false,"fe05":false,"fe07":false,"be01":false,"fe03":true}. Demais GT-FE: ver EXPERIMENTS.md.

## Reauditoria GT-FE-02/03/06 2026-12-24T19:59Z (HTTP, checklist executável)
- Ambiente: cópia efêmera própria http://127.0.0.1:3106 (cópia isolada de .local-db via pglite :54332 + scripts/dev-app.mjs, padrão health-check-ephemeral; build dev corrente do repo). Encerrada ao fim: portas 3106/54332 livres (true); porta 3000 intocada (busy=false). A 1ª tentativa efêmera falhou por quoting do shell (exit 1, sem métricas) e foi descartada; valores abaixo são do rerun completo.
- Sessões futuras na cópia: 4 (ids 21-01-2027-22h18, 30-01-2027-08h54).

| Ticket | Parecer | Evidência |
|---|---|---|
| GT-FE-06 /admin noindex | **OK** | GET /admin 200; meta robots='noindex, nofollow'; title='Área da equipe | Meqe Cine' |
| GT-FE-03 sitemap+robots | **OK** | GET /sitemap.xml 200; locs=8 únicos=8; sessaoLocs=4; ids na sitemap 4/4; lastmod ausente (count=0, estável entre 2 leituras — omitir é aceito pela spec); robots.txt com Sitemap: = true |
| GT-FE-02 metadata | **NOK parcial** | Títulos OK: t1='Sessão E2E 1797124694421 · 21/01 22:18 | Meqe Cine', t2='Sessão E2E editada · 04/02 08:54 | Meqe Cine' (distintos, <=60, com filme+hora do starts_at; divergência t2 x id 30-01 é artefato de seed E2E editado, não do FE). Home/meia titles OK. NOK: description com 100 chars nas 2 sessões (spec: 120-155) — ajustar o texto em generateMetadata da sessão. |

Código na sonda: {"fe06":true,"fe03":true,"fe01":false,"fe02":false,"fe04":true,"fe05":true,"fe07":true,"be01":true,"da01":false}.

## Reauditoria GT-FE-01/02/03/04/06 2026-12-24T20:01Z
- Ambiente: cópia efêmera própria :3106 (encerrada; portas livres={"app3106":true,"db54332":true}). Checklist: company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md. Porta 3000 intocada (busy=false).
| Ticket | Parecer | Evidência |
|---|---|---|
| GT-FE-01 SSR hrefs | NOK | href="/sessao/ na home=3 (futuras=4); amostra assentos status=200 |
| GT-FE-02 metadata | NOK | t1='Sessão E2E 1797124694421 · 21/01 22:18 | Meqe Cine' t2='Sessão E2E editada · 04/02 08:54 | Meqe Cine' distinct=true le60=true timeStartsAt=true filme=true; desc lens=100/100 ok=false d1='Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.' d2='Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.'; homeOk=true meiaOk=true |
| GT-FE-03 sitemap+robots | OK | locs=8 uniq=8 sessaoLocs=4 ids=4/4 lastmodN=0 minAge=null lastmodOk=true robotsSitemap=true |
| GT-FE-04 JSON-LD | OK | home válidos 2/2: Sessão E2E 1797124694421 image:true(200) offers:true status:true org:true | Sessão E2E editada image:true(200) offers:true status:true org:true | Sessão E2E editada image:true(200) offers:true status:true org:true | UI Programação 1797817843970 image:true(200) offers:true status:true org:true; sessão válidos 3/3: Sessão de Sessão E2E 1797124694421 image:true(200) offers:true status:true org:true |
| GT-FE-06 noindex | OK | /admin robots='noindex, nofollow' title='Área da equipe | Meqe Cine' |

Código (sonda): {"fe06":true,"fe03":true,"fe01":false,"fe02":false,"fe04":true,"fe05":true,"fe07":true,"be01":true,"da01":false}.

## Reauditoria GT-FE-01..06 2026-12-24T20:02Z
- Ambiente: cópia efêmera própria :3106 (encerrada; portas livres={"app3106":true,"db54332":true}). Checklist: company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md. Porta 3000 intocada (busy=false). Futuras: 4 ids=21-01-2027-22h18, 30-01-2027-08h54.
| Ticket | Parecer | Evidência |
|---|---|---|
| GT-FE-01 SSR hrefs | NOK | hrefs ocorrências=3 únicos=3 vs futuras=undefined; faltantes=["21-01-2027-22h18"] itens=[{"id":"21-01-2027-22h18","title":"Sessão E2E 1797124694421","startsAt":"2027-01-22T01:18:00.000Z","seatCapacity":12,"availableSeats":0,"halfTicketsRemaining":0}]; amostra status=200 |
| GT-FE-02 metadata | NOK | t1='Sessão E2E 1797124694421 · 21/01 22:18 | Meqe Cine' t2='Sessão E2E editada · 04/02 08:54 | Meqe Cine' distinct=true le60=true time=true filme=true; desc lens=100/100 ok=false d1='Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.' d2='Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.'; homeOk=true meiaOk=true |
| GT-FE-03 sitemap+robots | OK | locs=8 uniq=8 sessaoLocs=4 ids=4/4 lastmodN=0 minAge=null lastmodOk=true robotsSitemap=true |
| GT-FE-04 JSON-LD | OK | home 2/2: Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | UI Programação 1797817843970 img:true(200) offers:true status:true org:true; sessão 3/3: Sessão de Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true |
| GT-FE-05 MovieTheater/NAP | OK | theaters=[{"telephone":"+55-14-3441-5632","priceRange":"R$ 20–40","hasImage":true,"hasOpeningHours":false}]; telefone no HTML=true; openingHours presente em algum theater = NOK por spec (aguarda Pedro) |
| GT-FE-06 noindex | OK | /admin robots='noindex, nofollow' title='Área da equipe | Meqe Cine' |

Código (sonda): {"fe06":true,"fe03":true,"fe01":false,"fe02":false,"fe04":true,"fe05":true,"fe07":true,"be01":true,"da01":false}. GT-FE-07 fora desta reauditoria (após cliente do FE, ordem CEO).

## Reauditoria GT-FE-01..06 (RESULT_JSON completo) 2026-12-24T22:09Z — SEM VEREDITO
- Run sem RESULT_JSON capturável (exit=0, stage=dev-app, err=dev-app nao respondeu, portsFree={"app3106":true,"db54332":true}). Por regra: sem RESULT_JSON não há parecer OK/NOK. Último veredito válido permanece o do rerun com RESULT_JSON de 2026-12-24T20:01Z/20:02Z.

## Reauditoria GT-FE-01..06 (RESULT_JSON) 2026-12-24T22:09Z
- Ambiente: copia efemera propria :3106 v4 (encerrada; portas livres={"app3106":true,"db54332":true}; readyVia=http://127.0.0.1:3106; 3000 busy=false). Saída completa: company/growth/reaudit-output.json. Esta seção supersede o registro sem-veredito imediatamente anterior (mesma data, efêmera v3 sem resposta do dev-app).
| Ticket | Parecer | Evidência |
|---|---|---|
| GT-FE-01 | OK | hrefs=4 únicos=4 futuras=undefined faltantes=[] itens=[] amostra=200 |
| GT-FE-02 | NOK | t1='Sessão E2E 1797124694421 · 21/01 22:18 | Meqe Cine' t2='Sessão E2E editada · 04/02 08:54 | Meqe Cine' distinct=true le60=true time=true filme=true; desc 100/100 ok=false d1='Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.' d2='Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.'; homeOk=true meiaOk=true |
| GT-FE-03 | OK | locs=8 uniq=8 sessaoLocs=4 ids=4/4 lastmodN=0 lastmodOk=true robotsSitemap=true |
| GT-FE-04 | OK | home 2/2: Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | UI Programação 1797817843970 img:true(200) offers:true status:true org:true; sessão 3/3: Sessão de Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true |
| GT-FE-05 | OK | theaters=[{"telephone":"+55-14-3441-5632","priceRange":"R$ 20–40","hasImage":true,"hasOpeningHours":false}] footerPhone=true |
| GT-FE-06 | OK | robots='noindex, nofollow' title='Área da equipe | Meqe Cine' |

## Fechamento GT-FE-01/FE-04 + FE-02 desc 2026-12-24T22:10Z
- Ambiente: copia efemera propria :3106 v4 (encerrada; portas livres={"app3106":true,"db54332":true}). Saída completa: company/growth/reaudit-output.json. Porta 3000 intocada (busy=false).
| Ticket | Parecer | Evidência |
|---|---|---|
| GT-FE-01 SSR href/sessão aberta | FECHADO OK | hrefs=4 únicos=4 futuras=undefined faltantes=[] itens=[] amostra=200 |
| GT-FE-04 JSON-LD offers/image | FECHADO OK | home 2/2: Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | UI Programação 1797817843970 img:true(200) offers:true status:true org:true; sessão 3/3: Sessão de Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true |
| GT-FE-02 description | NOK (description mantem lens 100/100) | desc lens=100/100 descOk=false d1='Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.' d2='Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.'; títulos distinct=true time=true filme=true; código: verificar no servido |
| GT-FE-03/05/06 (reconfirmação) | 03=OK 05=OK 06=OK | mesmo RESULT_JSON (detalhes na seção anterior com RESULT_JSON completo) |

## Parecer final GT-FE-01..06 2026-12-24T22:11Z
- Ambiente: copia efemera propria :3106 v4 (encerrada; portas livres={"app3106":true,"db54332":true}). Saída completa: company/growth/reaudit-output.json (RESULT_JSON). Porta 3000 intocada (busy=false). Meta CEO: FE-01..06 OK, FE-05 parcial por openingHours do Pedro (nomeado abaixo).
| Ticket | Parecer final | Evidência |
|---|---|---|
| GT-FE-01 SSR hrefs | OK | hrefs=4 únicos=4 futuras=undefined faltantes=[] itens=[] amostra=200 (diagnóstico anterior 3/4 era sessão lotada sem link; critério: href por sessão aberta) |
| GT-FE-02 metadata/description | OK | t1='Sessão E2E 1797124694421 · 21/01 22:18 | Meqe Cine' t2='Sessão E2E editada · 04/02 08:54 | Meqe Cine' distinct=true le60=true time=true filme=true; desc lens=155/152 descOk(120-155,Tupã,40,distintas)=true d1='Sessão de Sessão E2E 17971246944 em Tupã – SP, quinta-feira, 21 de janeiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.' d2='Sessão de Sessão E2E editada em Tupã – SP, quinta-feira, 4 de fevereiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.'; homeOk=true meiaOk=true |
| GT-FE-03 sitemap+robots | OK | locs=8 uniq=8 sessaoLocs=4 ids=4/4 lastmodN=0 lastmodOk=true robotsSitemap=true |
| GT-FE-04 JSON-LD | OK | home 2/2: Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | UI Programação 1797817843970 img:true(200) offers:true status:true org:true; sessão 3/3: Sessão de Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true |
| GT-FE-05 MovieTheater/NAP | OK parcial (openingHours pendente do Pedro — nomeado) | theaters=[{"telephone":"+55-14-3441-5632","priceRange":"R$ 20–40","hasImage":true,"hasOpeningHours":false}] footerPhone=true — parcial SO por openingHoursSpecification, que aguarda horário oficial do Pedro (nomeado; ausência atual está correta pela spec) |
| GT-FE-06 noindex | OK | robots='noindex, nofollow' title='Área da equipe | Meqe Cine' |

## Fechamento FE-01/FE-02 2026-12-24T22:12Z
- Ambiente: copia efemera propria :3106 v4 (encerrada; portas livres={"app3106":true,"db54332":true}). Checklist: company/growth/GT-FE-ACCEPTANCE-CHECKLIST.md. Saída completa: company/growth/reaudit-output.json. Porta 3000 intocada (busy=false). Escopo deste fechamento: GT-FE-01 e GT-FE-02 (demais tickets: parecer anterior com RESULT_JSON).
| Ticket | Parecer final | Evidência |
|---|---|---|
| GT-FE-01 href SSR/sessão aberta | FECHADO OK | hrefs ocorrências=4 únicos=4 futuras=undefined faltantes=[] itensFaltantes=[] amostra=200 (diagnóstico: faltante com availableSeats=0 = lotada sem link) |
| GT-FE-02 metadata/description | FECHADO OK | t1='Sessão E2E 1797124694421 · 21/01 22:18 | Meqe Cine' t2='Sessão E2E editada · 04/02 08:54 | Meqe Cine' distinct=true le60=true timeStartsAt=true filme=true; desc lens=155/152 descOk=true d1='Sessão de Sessão E2E 17971246944 em Tupã – SP, quinta-feira, 21 de janeiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.' d2='Sessão de Sessão E2E editada em Tupã – SP, quinta-feira, 4 de fevereiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.'; homeOk=true meiaOk=true |
| GT-FE-05 (contexto) | OK parcial (openingHoursSpecification ausente — aguarda horario oficial do Pedro, nomeado; nao trava os demais OK) | theaters=[{"telephone":"+55-14-3441-5632","priceRange":"R$ 20–40","hasImage":true,"hasOpeningHours":false}] footerPhone=true |

## Parecer final consolidado GT-FE-01..06 2026-12-24T22:12Z — SEM VEREDITO NOVO
- Run sem métricas (patch=patched, exit=1, stage=null, err=null). Sem RESULT_JSON com métricas não há parecer novo; vale o último válido com RESULT_JSON (2026-12-24T22:12Z). Nível A: sem sondas de eventos nesta rodada.

## Parecer final consolidado GT-FE-01..06 (rerun RESULT_JSON) 2026-12-24T22:13Z
- Ambiente: copia efemera propria :3106 v5 corrigido (encerrada; portas livres={"app3106":false,"db54332":false}; 3000 busy=false). Saída completa: company/growth/reaudit-output.json. Supersede o registro SEM VEREDITO desta data (v5 inicial falhou por ERR_MODULE_NOT_FOUND do pg fora do projeto; import corrigido via createRequire da raiz).
| Ticket | Parecer final | Evidência |
|---|---|---|
| GT-FE-01 SSR hrefs | OK | hrefs=4 únicos=4 futuras=undefined faltantes=[] itens=[] amostra=200 |
| GT-FE-02 metadata/description | OK | t1='Sessão E2E 1797124694421 · 21/01 22:18 | Meqe Cine' t2='Sessão E2E editada · 04/02 08:54 | Meqe Cine' distinct=true le60=true time=true filme=true; desc 155/152 descOk=true d1='Sessão de Sessão E2E 17971246944 em Tupã – SP, quinta-feira, 21 de janeiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.' d2='Sessão de Sessão E2E editada em Tupã – SP, quinta-feira, 4 de fevereiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.'; homeOk=true meiaOk=true |
| GT-FE-03 sitemap+robots | OK | locs=8 uniq=8 sessaoLocs=4 ids=4/4 lastmodN=0 lastmodOk=true robotsSitemap=true |
| GT-FE-04 JSON-LD | OK | home 2/2: Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | Sessão E2E editada img:true(200) offers:true status:true org:true | UI Programação 1797817843970 img:true(200) offers:true status:true org:true; sessão 3/3: Sessão de Sessão E2E 1797124694421 img:true(200) offers:true status:true org:true |
| GT-FE-05 MovieTheater | OK parcial (openingHours do Pedro — nomeado) | theaters=[{"telephone":"+55-14-3441-5632","priceRange":"R$ 20–40","hasImage":true,"hasOpeningHours":false}] footerPhone=true — parcial só por openingHoursSpecification (horário oficial do Pedro, nomeado; ausência atual conforme spec) |
| GT-FE-06 noindex | OK | robots='noindex, nofollow' title='Área da equipe | Meqe Cine' |

## Baseline Nível A — sondas de endpoint (só cópia descartável)
- POST /api/eventos: válido(page_view c/ path /reserva/<uuid> + prop extra order_id)=204 (esperado 204); nome desconhecido=204 (400); corpo >1KB=204 (413); linha gravada=undefined dbErr=dbUrl is not defined.
- Nível A NÃO fechado por Growth: faltam CA-3 da Segurança como gate formal, E2E de compra da QA (checkout_submit+reservation_created) e reconciliação≤5% de Dados na janela QA. Correção do import pg registrada; nenhuma sonda rodou em banco vivo (só cópia efêmera encerrada).

## Parecer final FE-01/FE-02/FE-07 2026-12-24T22:14Z
- Ambiente: copia efemera propria :3106 v6 (encerrada; portas livres script={"app3106":true,"db54332":true} externa3106Livre=true; 3000 busy=false). Saída completa: company/growth/reaudit-output.json (RESULT_JSON). Sem RESULT_JSON com métricas não há parecer — esta seção só existe com métricas capturadas.
| Ticket | Parecer final | Evidência |
|---|---|---|
| GT-FE-01 href SSR/sessão aberta | FECHADO OK | hrefs=4 únicos=4 futuras=undefined faltantes=[] itens=[] amostra=200 (diagnóstico href lotada: faltante com availableSeats=0) |
| GT-FE-02 metadata/description | FECHADO OK | t1='Sessão E2E 1797124694421 · 21/01 22:18 | Meqe Cine' t2='Sessão E2E editada · 04/02 08:54 | Meqe Cine' distinct=true le60=true time=true filme=true; desc 155/152 descOk=true d1='Sessão de Sessão E2E 17971246944 em Tupã – SP, quinta-feira, 21 de janeiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.' d2='Sessão de Sessão E2E editada em Tupã – SP, quinta-feira, 4 de fevereiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.'; homeOk=true meiaOk=true |
| GT-FE-07 eventos no ar | NOK parcial (endpoint responde, mas status/sanitizacao divergem do EVENT-CONTRACT) | POST /api/eventos (só cópia descartável): válido=204 (esperado 204) desconhecido=204 (400) oversized=204 (413); linha gravada=undefined dbErr=read ECONNRESET; cliente: track.ts=EXISTS hitsDisparo=0 (E2E de compra segue com QA) |
| GT-FE-05 (contexto) | OK parcial (openingHours do Pedro — nomeado) | theaters=[{"telephone":"+55-14-3441-5632","priceRange":"R$ 20–40","hasImage":true,"hasOpeningHours":false}] footerPhone=true — parcial só por openingHoursSpecification (Pedro, nomeado; não trava os demais OK) |

Baseline Nível A: NÃO fechada por Growth — sondas acima são parciais (endpoint/sanitização na cópia); faltam CA-3 formal da Segurança, E2E de compra da QA e reconciliação≤5% de Dados na janela QA.

## Fechamento FE-02 (description) 2026-12-24T22:16Z
- Ambiente: copia efemera propria :3106 v6 (capture completa; encerrada, portas livres script={"app3106":true,"db54332":true} externa3106Livre=true; 3000 busy=false). Saída completa: company/growth/reaudit-output.json (RESULT_JSON). Escopo: re-checagem FE-02 pós-correção do Frontend no generateMetadata (description 120-155 nas 2 sessões); demais tickets conforme seção anterior com RESULT_JSON.
| Ticket | Parecer final | Evidência |
|---|---|---|
| GT-FE-02 description 120-155 | FECHADO OK | desc lens=155/152 descOk(distintas,120-155,Tupã,40)=true d1='Sessão de Sessão E2E 17971246944 em Tupã – SP, quinta-feira, 21 de janeiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.' d2='Sessão de Sessão E2E editada em Tupã – SP, quinta-feira, 4 de fevereiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.'; títulos distinct=true le60=true timeStartsAt=true filme=true homeOk=true meiaOk=true; caminho no código: sessPage com description=true |
| GT-FE-01 (reconfirmação) | OK | hrefs únicos=4/undefined faltantes=[] |
| GT-FE-05 (contexto) | OK parcial (openingHoursSpecification ausente — horario oficial do Pedro, nomeado; nao trava os demais OK) | theaters=[{"telephone":"+55-14-3441-5632","priceRange":"R$ 20–40","hasImage":true,"hasOpeningHours":false}] footerPhone=true |

## Fechamento FE-02 (dois caminhos) 2026-12-24T22:17Z
- Ambiente: copia efemera propria :3106 v7 (meta+OG) (encerrada; portas livres script={"app3106":true,"db54332":true} externa3106Livre=true; 3000 busy=false). Saída completa: company/growth/reaudit-output.json (RESULT_JSON). Escopo: FE-02 pós-fix nos dois caminhos (meta description + og:description, 120-155 nas 2 sessões).
| Caminho | Resultado | Evidência |
|---|---|---|
| meta description | lens=155/152 descOk=true | d1='Sessão de Sessão E2E 17971246944 em Tupã – SP, quinta-feira, 21 de janeiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.' d2='Sessão de Sessão E2E editada em Tupã – SP, quinta-feira, 4 de fevereiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.' |
| og:description | lens=155/152 ogDescOk=true | og1='Sessão de Sessão E2E 17971246944 em Tupã – SP, quinta-feira, 21 de janeiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.' og2='Sessão de Sessão E2E editada em Tupã – SP, quinta-feira, 4 de fevereiro de 2027. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.' |
| GT-FE-02 (consolidado) | FECHADO OK | títulos distinct=true le60=true time=true filme=true; homeOk=true meiaOk=true |
| GT-FE-05 (contexto) | OK parcial (openingHours do Pedro — nomeado) | theaters=[{"telephone":"+55-14-3441-5632","priceRange":"R$ 20–40","hasImage":true,"hasOpeningHours":false}] footerPhone=true — parcial só por openingHoursSpecification (horário oficial do Pedro, nomeado; não trava os demais OK) |

Demais tickets (FE-01/03/04/06): vereditos OK da reauditoria com RESULT_JSON imediatamente anterior; métricas desta rodada p/ eles: FE-01=OK FE-03=OK FE-04=OK FE-06=OK.
Baseline Nível A: CA-3 nas fontes=["## 2026-12-24 16:53 - Ciclo 21 (TOKEN+CA-3 tick4): EV-RL fechado (probe meu estava errado); parecer token vigente","- Feito: diagnostico EV-RL em runtime efemero novo (73 posts mesmo IP -> 60 gravados, quota=60 exata) - anomalia do ciclo 18 era bug do meu probe (enviei tupla array em vez de objeto; validador descartou certo). CA-3/EV ","## 2026-12-24 16:53 - Ciclo 20 (CA-3+TOKEN): CA-3 concluido carimbado; parecer token destrava Fatia 1","- Feito: (1) CA-3/EV declarado concluido com a execucao do ciclo 18 em copia efemera propria (100 eventos+adversariais, scan 0/0, DNT ok; EV-RL anomalia ao Backend) - janela QA conferida fechada no ciclo 19; (2) parecer "]; sondas eventos (só cópia descartável)={"validPageViewStatus":204,"unknownNameStatus":204,"oversizedStatus":204,"dbCheckError":"read ECONNRESET"}. Nível A não é fechado por Growth — depende do cruzamento CA-3 da QA/Segurança + E2E + reconciliação Dados na janela QA.

## Baseline Nível A — ensaio sintético 2026-12-24T22:19Z — SEM MEDIÇÃO
- Run sem métricas/sintético no RESULT_JSON (patch=v8 patched (segment replace), exit=0, stage=done, err=undefined, eventos={"validPageViewStatus":204,"unknownNameStatus":204,"oversizedStatus":204,"malformedStatus":204,"dbCheckError":"read ECONNRESET"}). Sem RESULT_JSON com métricas não há medição; vale o último registro válido em REVIEWS.md.

## Janela QA: FE-07 + sondas Nível A 2026-12-24T22:20Z
- Ambiente: janela QA :3102 (GETs + sondas de eventos no DB dela; 3102 continua no ar=true). Saída completa: company/growth/reaudit-output.json (RESULT_JSON). Sondas de eventos escritas SOMENTE no DB isolado da QA (janela estendida, por ordem CEO); nada em produção, porta 3000 intocada (busy=false).
| Item | Parecer | Evidência |
|---|---|---|
| GT-FE-07 eventos no ar | NOK parcial (ver evidencia: statuses/sanitizacao/cliente) | POST /api/eventos: page_view(valid c/ order_id extra)=204 screening_click x2=[204,204] desconhecido=204 oversized=204 malformado=204 (contrato espera 204/204/400/413/400); contagens pós-sonda={}; linha gravada=null; cliente grep hits=0 (browser E2E = QA) |
| GT-FE-01 SSR hrefs (recheck) | OK | hrefs=1 únicos=1 futuras=undefined faltantes=[] |
| GT-FE-02 metadata (recheck) | NOK | desc meta 100/null descOk=false; OG 155/null ogDescOk=false; títulos distinct=false time=false |
| GT-FE-03/04/06 (reconfirmação) | 03=OK 04=OK 06=OK | home 2/2: Sessão de demonstração (local) img:true(200) offers:true status:true org:true; sitemap sessaoLocs=1 robotsSitemap=true; admin robots='noindex, nofollow' |
| GT-FE-05 (contexto) | OK parcial (openingHours do Pedro — nomeado) | theaters=[{"telephone":"+55-14-3441-5632","priceRange":"R$ 20–40","hasImage":true,"hasOpeningHours":false}] footerPhone=true — parcial só por openingHoursSpecification (horário oficial do Pedro, nomeado; não trava os demais OK) |
| RF-6 (DB QA, pós-sondas) | eventos reservation_created 7d=0 pedidos 7d=0 | Sondas sintéticas Growth na janela QA; reconciliação formal/B é de Dados+QA com tráfego real (Nível B) |

CA-3 nas fontes: ["- Proximo: re-checar F2-1 apos fix FE; CA-3 HTTP cruzado na janela QA quando abrir.","## 2026-12-24 16:53 - Ciclo 21 (TOKEN+CA-3 tick4): EV-RL fechado (probe meu estava errado); parecer token vigente","- Feito: diagnostico EV-RL em runtime efemero novo (73 posts mesmo IP -> 60 gravados, quota=60 exata) - anomalia do ciclo 18 era bug do meu probe (enviei tupla array em vez de objeto; validador descar"]. Nível A formal não é declarado por Growth: depende E2E de compra (browser) da QA + reconciliação de Dados + gate Segurança na janela dela.

## FE-07 linha gravada (janela QA, leitura pós-e2e) 2026-12-24T22:23Z
- Ambiente: janela QA :3102 (leitura somente-leitura pos-e2e; 3102 segue no ar=true; 3000 busy=false). Somente SELECTs no DB isolado da QA (:54331); nenhum POST/escrita nesta rodada; junto da captura do Dados (sinais no relatório dela: ["- Feito: reli o log do capturador (ultima linha 22:21:01Z, todos POLL 0/0 - nenhum evento/pedido chegou a existir nesta janela) e resondei a 3102 apos o restart: health DOWN + conexao recusada na 54331. O resta","- Bloqueio: nenhum em Dados. A execucao RF-6 real depende da proxima baseline da QA com janela estendida (anuncio no relatorio dela); GT-DA-02 gated em trafego real."]).
| Item | Parecer | Evidência |
|---|---|---|
| Linha page_view gravada/sanitizada | NOK | stored=null (path deve ser template do contrato; props sem chaves order/email/name/phone/user/cpf/token e sem '@') |
| Emissão do cliente (contagens) | NÃO COMPROVADA | contagens por nome={}; últimas linhas=[]; grep disparos no código=0 hits em [] |
| Varredura PII (DB QA) | count=0 | path/props com @ ou UUID no path (todas as linhas da janela) |
| RF-6 (DB QA, 7d) | eventos reservation_created=0 pedidos=0 diff=null% | Escopo: DB de teste da QA pós-e2e (não baseline de produção); aceite formal ≤5% é do Dados |
| GT-FE-07 (consolidado) | NOK parcial (ver evidencia) | Soma: sanitização + emissão + contrato medido nas rodadas anteriores (statuses 204 vs contrato registrados) |

CA-3 nas fontes: ["- Proximo: re-checar F2-1 apos fix FE; CA-3 HTTP cruzado na janela QA quando abrir.","## 2026-12-24 16:53 - Ciclo 21 (TOKEN+CA-3 tick4): EV-RL fechado (probe meu estava errado); parecer token vigente","- Feito: diagnostico EV-RL em runtime efemero novo (73 posts mesmo IP -> 60 gravados, quota=60 exata) - anomalia do ciclo 18 era bug do meu probe (enviei tupla array em vez de objeto; validador descartou certo)"]. Nível A formal segue dependendo do registro cruzado QA/Segurança + reconciliação do Dados sobre esta janela.

## FE-07 linha gravada (janela QA pós-e2e) 2026-12-24T22:24Z
- Ambiente: janela QA :3102 leitura somente-leitura pos-e2e (3102 segue no ar=true; 3000 busy=false). Somente SELECTs no DB isolado da QA (:54331); nenhum POST/escrita nesta rodada; coordenado com a captura do Dados (sinais: ["## [2026-12-24 19:24] Dados/Analytics - Ciclo 25 (JANELA REABERTA QA 19:23): sondagem 0/0 em hold, capturador rearmeado p/ fase pós-e2e","- Feito: a QA reabriu a janela estendida 3102 nesta rodada (hold 30min desde 19:23, anunciada no relatorio dela). Sondei somente-leitura: health 200 (22:24:00Z), eventos reservation_created nao-teste=0, pedidos"]). Critério CEO: status 204 (sondas anteriores) + props limpas na linha gravada = FE-07 OK.
| Item | Parecer | Evidência |
|---|---|---|
| Linha gravada sanitizada | SEM LINHA | storedPageView=null; últimas linhas=[] |
| Emissão/contagens | totalEventos=0 counts={} | cliente grep hits=0 (código); presença de page_view/screening_click no DB = false |
| Varredura PII (DB QA) | count=0 | path/props com @ ou UUID no path, todas as linhas da janela |
| RF-6 (DB QA, 7d) | eventos=0 pedidos=0 diff=null% | Escopo DB de teste QA pós-e2e; aceite formal ≤5% é do Dados |
| GT-FE-07 consolidado | NOK/SEM LINHA (ver evidencia) | CA-3 fontes=["- Proximo: re-checar F2-1 apos fix FE; CA-3 HTTP cruzado na janela QA quando abrir.","## 2026-12-24 16:53 - Ciclo 21 (TOKEN+CA-3 tick4): EV-RL fechado (probe meu estava errado); parecer token vigente","- Feito: diagnostico EV-RL em runtime efemero novo (73 posts mesmo IP -> 60 gravados, quota=60 exata) - anomalia do ciclo 18 era bug do meu probe (enviei tupla array em vez de objeto; validador descartou certo)"]; sinais QA=["## [2026-12-24 19:23] QA - JANELA 3102 REABERTA (anunciada antes das etapas; hold 30min) + BUG-QA-03 instrumentado; BUG-FE-LINT registrado","- Feito: o job da janela anterior morreu no restart do harness (hold nao concluido, sem JANELA FECHADA daquela rodada). REABERTA esta rodada com anuncio previo: baseline em background QA_HOLD_MS=1800000 (3102/."] |

## FE-07 linha gravada sanitizada (janela invertida) 2026-12-25T11:35Z — SEM VEREDITO
- Sem leitura: qaUp=false db54331=false runExit=null stage=null err=null. Nenhuma escrita Growth; repetir a leitura quando a janela tiver linhas pós-e2e.

## FE-07 linha gravada sanitizada (janela invertida pós-steps) 2026-12-25T11:36Z
- Ambiente: janela QA :3102 leitura somente-leitura pos-steps (3102 segue no ar=true; 3000 busy=false; nenhum POST/escrita Growth). Coordenado com a captura do Dados (sinais: ["## [2026-12-25 08:35] Dados/Analytics - Ciclo 27 (RF-6 VEREDITO FINAL): FUNNEL_SEM_EVENTOS com timestamps; P1-9 do Produto publicada, Backend ainda nao implementou orders","- Feito: publiquei o veredito final desta janela no METRICS §12 e no FUNNEL §8 com a timeline completa do capturador: armado 22:24:15Z, POLL 0/0 ate 22:30:45Z, banco da janela caiu 22:30:55Z ainda em hold (ante"]); sinais QA: ["## [2026-12-25 8:36] QA - JANELA 3102 INVERTIDA anunciada (etapas primeiro, hold 30min pos-steps depois); lint restaurado","- Feito: sequencia invertida por decisao do CEO (hold-antes morreu 2x nos restarts sem gerar coorte): scripts/qa-baseline.mjs agora roda e2e->ui->responsive PRIMEIRO e so entao segura a janela (QA_HOLD_MS pos-s"].
| Item | Parecer | Evidência |
|---|---|---|
| Linha page_view gravada/sanitizada | SEM LINHA | stored=null; últimas=[] |
| Emissão (contagens DB QA) | total=0 clientEmitted=false | counts={}; grep cliente hits=0 arquivos=[] |
| Varredura PII | count=0 | path/props com @ ou UUID no path (todas as linhas da janela) |
| RF-6 (DB QA, 7d) | eventos=0 pedidos=1 diff=100% (aceite≤5%: false) | Escopo janela de teste QA pós-steps; aceite formal é do Dados |
| GT-FE-07 consolidado | SEM LINHA (janela ainda 0 eventos na leitura pos-steps) | CA-3 fontes=["- Proximo: re-checar F2-1 apos fix FE; CA-3 HTTP cruzado na janela QA quando abrir.","## 2026-12-24 16:53 - Ciclo 21 (TOKEN+CA-3 tick4): EV-RL fechado (probe meu estava errado); parecer token vigente"] |

## FE-07 linha gravada sanitizada (janela invertida/demo) 2026-12-27T23:26Z — SEM VEREDITO
- Sem DB legível: appPorts=[3000,3084,3102] dbPorts=[] tentativas=[]. Sinais: QA=["## [2026-12-25 8:36] QA - JANELA 3102 INVERTIDA anunciada (etapas primeiro, hold 30min pos-steps depois); lint restaurado","- Feito: sequencia invertida por decisao do CEO (hold-antes morreu 2x nos restarts sem gerar coorte): scripts/qa-baseline.mjs agora roda e2e->ui->responsive PRIMEIRO e so entao segura a janela (QA_HOLD_MS pos-s"] Dados=["## [2026-12-25 08:36] Dados/Analytics - Ciclo 28 (JANELA INVERTIDA QA): capturador rearmeado p/ fase pós-steps, sondagem 0/0 inicial","- Feito: a QA reabriu a janela em formato INVERTIDO (anuncio dela 08:36: etapas PRIMEIRO em foreground com QA_KEEP_DB=1 gerando compras/eventos no .local-db-qa-e2e; depois hold pos-steps de 30min reabrindo o mesmo banco "] DevOps=["- Loop do ciclo: `node scripts/health-loop.mjs` exit 0 - OPS_JSON failures=3 checks=7 failed=[banco :54328; app :3000; GET /] warned=[GET /api/health]; efemero exit 0; `RESULT_JSON {ok:true, externalDown:true, healthStat","- Bloqueio: externa :3000/:54328 fora (sondagem viva pendente); Fase 1 da spec aguarda aprovacao; criptografia aguarda Pedro. Nenhum tecnico aberto em DevOps."]. Nenhuma escrita Growth; repetir a leitura quando houver DB da janela/demo acessível com linhas pós-e2e.

## FE-07 linha gravada sanitizada (janela invertida/demo, leitura complementar) 2026-12-27T23:26Z — SEM VEREDITO
- Sem DB legível: dbPorts=[] tentativas=[]. Sinais: QA=["## [2026-12-25 8:36] QA - JANELA 3102 INVERTIDA anunciada (etapas primeiro, hold 30min pos-steps depois); lint restaurado","- Feito: sequencia invertida por decisao do CEO (hold-antes morreu 2x nos restarts sem gerar coorte): scripts/qa-baseline.mjs agora roda e2e->ui->responsive PRIMEIRO e so entao segura a janela (QA_HOLD_MS pos-s"] Dados=["## [2026-12-25 08:36] Dados/Analytics - Ciclo 28 (JANELA INVERTIDA QA): capturador rearmeado p/ fase pós-steps, sondagem 0/0 inicial","- Feito: a QA reabriu a janela em formato INVERTIDO (anuncio dela 08:36: etapas PRIMEIRO em foreground com QA_KEEP_DB=1 gerando compras/eventos no .local-db-qa-e2e; depois hold pos-steps de 30min reabrindo o mesmo banco "] DevOps=["- Loop do ciclo: `node scripts/health-loop.mjs` exit 0 - OPS_JSON failures=3 checks=7 failed=[banco :54328; app :3000; GET /] warned=[GET /api/health]; efemero exit 0; `RESULT_JSON {ok:true, externalDown:true, healthStat","- Bloqueio: externa :3000/:54328 fora (sondagem viva pendente); Fase 1 da spec aguarda aprovacao; criptografia aguarda Pedro. Nenhum tecnico aberto em DevOps."]. Nenhuma escrita Growth; repetir a leitura quando houver DB da janela/demo acessível com linhas pós-e2e.
