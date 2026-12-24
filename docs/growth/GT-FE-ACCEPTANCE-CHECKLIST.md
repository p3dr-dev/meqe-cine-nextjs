# Checklist de aceite GT-FE-01..07 - cobrança ao Frontend (SEO P0 + cliente G-01)

- **Dono:** Growth cobra; Frontend entrega; QA sustenta o ambiente. **Atualizado:** 2026-12-24T19:56Z.
- **Pré-condição:** servidor isolado da QA em 3102+ (ou porta publicada no relatório da QA) com build pós-merge do Frontend e >=2 sessões futuras abertas no banco. Registrar data/porta/build junto da evidência.
- **Base dos comandos:** $B='http://127.0.0.1:3102' — trocar pela porta publicada. Usar Invoke-WebRequest/fetch; curl via cmd quebrou quoting em 2026-12-24.
- **Ids:** $ids=(Invoke-RestMethod "$B/api/sessoes").screenings | Select-Object -First 2 -ExpandProperty id
- **Formato de entrega por ticket:** causa/arquivos do diff + comandos abaixo com saída colada + data/porta. Growth emite OK/NOK em company/growth/REVIEWS.md; NOK devolve só o ticket.
- **Ordem de cobrança:** GT-FE-06 -> GT-FE-03 -> GT-FE-02 -> GT-FE-01 -> GT-FE-04 -> GT-FE-05 (parcial) -> GT-FE-07.
- **Sequência CEO (2026-12-24T19:56Z):** Frontend entrega a UI do P0-3 antes dos GT-FE de SEO - cobrar GT-FE só após essa entrega; Backend GT-BE-01 liberado após Dados zerar. Reauditoria só após GT-FE entrar.
- **Estado na criação (2026-12-24T19:56Z):** todos PENDENTE no código ({"fe06":false,"fe03":false,"fe01":false,"fe02fixo":true,"fe04offersHome":false,"fe05theater":false,"fe05footerPhone":false,"fe07track":false,"be01":false,"da01":false}); sonda QA: fora (status=0).

## GT-FE-06 (G-07) - /admin noindex [XS, cobrar primeiro]
- Cmd: $h=(Invoke-WebRequest "$B/admin" -UseBasicParsing).Content; $h -match 'name="robots" content="noindex, nofollow"'
- Passa: True; <title> 'Área da equipe | Meqe Cine'; /admin ausente do sitemap.
## GT-FE-03 (G-04) - sitemap + robots
- Cmds: $s1=(Invoke-WebRequest "$B/sitemap.xml" -UseBasicParsing).Content; Start-Sleep 5; $s2=...; contar <loc> e <loc>.../sessao/; $s1 -match '<lastmod>'; (Invoke-WebRequest "$B/robots.txt" -UseBasicParsing).Content -match 'Sitemap:'
- Passa: cada sessão futura aberta 1x, sem duplicado; lastmod ausente ou estável (nunca o instante da requisição); robots declara Sitemap:; sitemap 200. Banco-fora: revisar try/catch no código (não derrubar o banco da QA).
## GT-FE-02 (G-03) - metadata de sessão/home/meia-entrada
- Cmds: p/ cada $id: $h=GET "$B/sessao/$id/assentos"; extrair <title>, meta description, og:title.
- Passa: 2 títulos distintos <=60 chars com filme+'dd/mm HH:mm'; 2 descriptions distintas 120-155 com filme, data, Tupã e 'R$ 40'; home='Meqe Cine Tupã | Programação, ingressos e meia-entrada'; meia='Meia-entrada em Tupã | Meqe Cine'.
## GT-FE-01 (G-02) - programação SSR com links
- Cmds: $h=GET "$B/"; ([regex]::Matches($h,'href="/sessao/')).Count; comparar com (Invoke-RestMethod "$B/api/sessoes").screenings.Count; GET em 1 href p/ confirmar 200.
- Passa: contagem >= sessões futuras abertas; programação visível sem JS (curl já prova SSR; QA confirma no browser com JS bloqueado, sem erro de hidratação no console, sem fetch duplicado de /api/sessoes no 1º render).
## GT-FE-04 (G-05) - JSON-LD Event com offers/image
- Cmds: extrair <script type="application/ld+json"> da home e de 1 sessão; ConvertFrom-Json em cada bloco.
- Passa: JSON válido; Event (home ItemList e sessão) com image absoluta (200), offers {price:'40.00', priceCurrency:'BRL', url, availability:'https://schema.org/InStock'}, eventStatus, eventAttendanceMode, organizer MovieTheater; colar resultado do validator.schema.org sem erros.
## GT-FE-05 (G-06 parcial) - MovieTheater + NAP
- Cmds: extrair JSON-LD do layout na home; $h -match '3441' (rodapé).
- Passa: MovieTheater telephone/priceRange/image corretos e telefone idêntico no rodapé. NOK automático: openingHoursSpecification presente sem confirmação do Pedro (horário segue pendente dele).
## GT-FE-07 (G-01 cliente) - track.ts + disparos
- Cmds/verificação: lib/shared/track.ts conforme EVENT-CONTRACT §8; grep track( nos componentes SeatPicker/TicketChooser/CheckoutForm/OrderStatus/InstallPrompt/layout; QA: fluxo E2E de compra gera checkout_submit+reservation_created; navegador com doNotTrack=1 não envia POST /api/eventos; nenhum payload com order_id/nome/e-mail/telefone.
- Passa: 10 eventos mapeados em §8 disparando; DNT respeitado; corpo <=1 KB; falha silenciosa. Sem GT-BE-01 no ar, E2E = NOK por dependência (cobrar Backend, não o FE).

## Regressões obrigatórias (toda entrega FE)
- Saídas de lint + tsc --noEmit + unit do Frontend anexadas; /entrar /conta /reserva/{id} /sessao/{id}/ingressos /sessao/{id}/checkout seguem noindex; /pagina-que-nao-existe=404; canonical 200 na home e nas sessões; /manifest.webmanifest e /opengraph-image 200.

## Fora deste checklist (Pedro, não trava GT-FE)
GSC/Bing envio de sitemap, Google Business Profile e horário oficial (openingHours) - registrados na revisão semanal de Growth.
