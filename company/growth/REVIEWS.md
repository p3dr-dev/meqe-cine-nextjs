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
