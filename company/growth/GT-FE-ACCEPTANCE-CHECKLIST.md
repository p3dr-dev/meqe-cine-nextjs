# Checklist de aceite executável GT-FE-01..07 (curl/grep exatos)

- **Uso:** Frontend roda antes de entregar; Growth reaudita depois com a QA. **Atualizado:** 2026-12-24T19:57Z. Ambiente: servidor isolado da QA (porta publicada; padrão $B abaixo). Rodar no PowerShell (curl.exe incluso); grep = Select-String no PS ou grep no Git Bash.
- **Sonda 2026-12-24T19:57Z:** GT-FE no código 2/7 {"GT-FE-01":false,"GT-FE-02":false,"GT-FE-03":true,"GT-FE-04":false,"GT-FE-05":false,"GT-FE-06":true,"GT-FE-07":false}; QA responde=true; alegado FE=["GT-FE-01","GT-FE-02","GT-FE-03","GT-FE-06"].

## Preparo
$B='http://127.0.0.1:3102'   # trocar pela porta publicada pela QA
curl.exe -s "$B/api/sessoes" -o sessoes.json
$j=Get-Content sessoes.json -Raw | ConvertFrom-Json; $j.screenings.Count; $j.screenings[0].id; $j.screenings[1].id
# Esperado: >=2 sessões futuras. Guardar $id1/$id2 da saída p/ os comandos abaixo.

## GT-FE-06 (G-07) /admin noindex
- Estado na sonda 2026-12-24T19:57Z: FEITO (código).
curl.exe -s "$B/admin" -o admin.html
Select-String -Path admin.html -Pattern 'name="robots" content="noindex, nofollow"'
# grep equivalente: grep -o 'name="robots" content="noindex, nofollow"' admin.html
# Esperado: exatamente a linha da meta robots (1 ocorrência) + title 'Área da equipe | Meqe Cine'. Falha: sem match = NOK.

## GT-FE-03 (G-04) sitemap + robots
- Estado na sonda 2026-12-24T19:57Z: FEITO (código).
curl.exe -s "$B/sitemap.xml" -o sitemap.xml; curl.exe -s "$B/robots.txt" -o robots.txt
Select-String -Path sitemap.xml -Pattern '<loc>' -AllMatches | ForEach-Object { $_.Matches.Count }
Select-String -Path robots.txt -Pattern 'Sitemap:'
Start-Sleep 10; curl.exe -s "$B/sitemap.xml" -o sitemap2.xml; Compare-Object (Get-Content sitemap.xml) (Get-Content sitemap2.xml)
# Esperado: locs >= futuras+4 com cada /sessao/<id>/assentos 1x; robots imprime 'Sitemap: <base>/sitemap.xml'; Compare-Object vazio (lastmod estável) ou nenhum <lastmod>. lastmod igual ao instante = NOK.

## GT-FE-02 (G-03) metadata
- Estado na sonda 2026-12-24T19:57Z: PENDENTE (código).
curl.exe -s "$B/sessao/$id1/assentos" -o s1.html; curl.exe -s "$B/sessao/$id2/assentos" -o s2.html
Select-String -Path s1.html,s2.html -Pattern '<title>[^<]*</title>'
Select-String -Path s1.html -Pattern 'name="description"' 
# Esperado: 2 titles distintos <=60 chars (filme + dd/mm HH:mm); 2 descriptions distintas 120-155 chars (filme, data, Tupã, R$ 40); og:title = title. Home: 'Meqe Cine Tupã | Programação, ingressos e meia-entrada'. Meia: 'Meia-entrada em Tupã | Meqe Cine'.

## GT-FE-01 (G-02) links SSR
- Estado na sonda 2026-12-24T19:57Z: PENDENTE (código).
curl.exe -s "$B/" -o home.html
Select-String -Path home.html -Pattern 'href="/sessao/' -AllMatches | ForEach-Object { $_.Matches.Count }
curl.exe -s -o NUL -w "%{http_code}" "$B/sessao/$id1/assentos"
# Esperado: contagem >= nº de sessões futuras do preparo; status 200. Complemento QA: sem-JS visível, console sem hidratação, sem fetch duplicado /api/sessoes.

## GT-FE-04 (G-05) Event JSON-LD
- Estado na sonda 2026-12-24T19:57Z: PENDENTE (código).
curl.exe -s "$B/" -o home.html; curl.exe -s "$B/sessao/$id1/assentos" -o s1.html
Select-String -Path home.html,s1.html -Pattern '"offers"','"image"','"eventStatus"','"organizer"'
# Esperado: JSON-LD parseável (ConvertFrom-Json sem erro em cada bloco); cada Event com image, offers{40.00,BRL,url,InStock}, eventStatus, organizer. Anexar validator.schema.org sem erros (home+sessão).

## GT-FE-05 (G-06 parcial) MovieTheater/NAP
- Estado na sonda 2026-12-24T19:57Z: PENDENTE (código).
curl.exe -s "$B/" -o home.html
Select-String -Path home.html -Pattern '"telephone"','"priceRange"','3441-5632','openingHoursSpecification'
# Esperado: telephone+priceRange no JSON-LD e 3441-5632 no rodapé (mesmo formato); openingHoursSpecification AUSENTE (0 matches) até o Pedro confirmar o horário — presente = NOK.

## GT-FE-07 (G-01 cliente) track + disparos
- Estado na sonda 2026-12-24T19:57Z: PENDENTE (código).
Select-String -Path components\*.tsx,app\*.tsx,lib\shared\track.ts -Pattern 'screening_click|seats_continue|checkout_submit|reservation_created|sendBeacon'
# Esperado: track.ts + chamadas nos pontos do EVENT-CONTRACT §8 (layout page_view; SeatPicker; TicketChooser; CheckoutForm; OrderStatus; InstallPrompt). Runtime (QA): E2E gera checkout_submit+reservation_created no banco; doNotTrack=1 sem POST; nenhum order_id/PII nos payloads. Sem GT-BE-01: NOK por dependência (Backend).

## Regressões (toda entrega)
curl.exe -s -o NUL -w "%{http_code}" "$B/pagina-que-nao-existe"   # Esperado: 404
curl.exe -s "$B/entrar" | Select-String 'noindex'   # Esperado: match (idem /conta, /reserva/[id], ingressos, checkout)
curl.exe -s "$B/manifest.webmanifest" -o manifest.json; Get-Content manifest.json -Raw | ConvertFrom-Json | Out-Null; 'JSON_OK'
# + FE anexa lint/tsc/unit (saída). Nota GT-FE-06: tsc exit 2 sob diagnóstico do Frontend (tick CEO) — aceite Growth é comportamental (comandos acima); gate de tsc verde é do FE/CTO.

## Registro de cobrança
Por ticket: data, porta QA, comando, saída colada, veredito OK/NOK em company/growth/REVIEWS.md. GSC/Bing/GBP/openingHours: Pedro — fora do aceite FE.
