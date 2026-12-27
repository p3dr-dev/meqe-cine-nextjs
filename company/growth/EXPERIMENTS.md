# Experimentos de Growth - Meqe Cine

Pré-requisito comum: **E-00 - instrumentação (G-01)**. Sem eventos, nenhum experimento abaixo é mensurável; só existe baseline de banco (pedidos criados/pagos/expirados/cancelados), que cobre a etapa final do funil.

## Status por ticket (atualizado 2026-12-27T23:26Z)

FE-07 linha gravada (leitura complementar coordenada, somente-leitura): SEM VEREDITO (nenhum DB legivel na leitura). Nível A: AGUARDANDO (sem leitura de DB disponivel) — RF-6 (DB lido) eventos7d=- pedidos7d=- diff=null% (aceite≤5%: false); sinais Dados=["## [2026-12-25 08:36] Dados/Analytics - Ciclo 28 (JANELA INVERTIDA QA): capturador rearmeado p/ fase pós-steps, sondagem 0/0 inicial","- Feito: a QA reabriu a janela em formato INVERTIDO (anuncio dela 08:36: etapas PRIMEIRO em foreground com QA_KEEP_DB=1 gerando compras/eventos no .local-db-qa-e2e; depois hold pos-steps de 30min reabrindo o mesmo banco "]; CA-3=["- Proximo: re-checar F2-1 apos fix FE; CA-3 HTTP cruzado na janela QA quando abrir.","## 2026-12-24 16:53 - Ciclo 21 (TOKEN+CA-3 tick4): EV-RL fechado (probe meu estava errado); parecer token vigente"].

| Ticket | Dono | Estado | Código | Precisa |
|---|---|---|---|---|
| GT-FE-07 cliente/eventos | Frontend+Backend | Parecer complementar 2026-12-27T23:26Z: SEM VEREDITO (nenhum DB legivel na leitura); sanitizada=false totalEventos=0 RF-6diff=null% (DB porta null) | endpoint presente | QA/Dados formais p/ Nível A |
| GT-FE-01 G-02 SSR hrefs | Frontend | OK (pareceres anteriores com RESULT_JSON) | FEITO | — |
| GT-FE-02 G-03 metadata | Frontend | OK fechado (meta+OG 120-155) | FEITO | — |
| GT-FE-03 sitemap+robots | Frontend | OK | FEITO | — |
| GT-FE-04 G-05 JSON-LD | Frontend | OK | FEITO | — |
| GT-FE-05 G-06 parcial | Frontend | OK parcial (openingHours do Pedro — nomeado) | FEITO | openingHours: Pedro |
| GT-FE-06 /admin noindex | Frontend | OK | FEITO | — |
| GT-BE-01 POST /api/eventos | Backend | Endpoint presente; contrato de status divergente registrado | FEITO (código) | Backend/QA/SEC |
| GT-DA-01 funil/RF-6 | Dados | Veredito RF-6 formal sobre a janela (sinais acima) | — | Dados publicar aceite formal |
| GT-DA-02 baseline 7d | Dados | Nível B só com tráfego real | — | Dados/QA/SEC |
| GT-QA-01 regressão | QA | Janela invertida dela; tabela final no relatório dela | — | QA |
| GT-SEC-01 PII/CA-3 | Segurança | CA-3 cruzado: ver sinais acima | — | Segurança/QA |

## Baseline E-00 (gate)
- Nível A formal fecha com RF-6 do Dados (aceite ≤5% publicado) + CA-3 cruzado registrado + linha FE-07 sanitizada na mesma janela/demo. Leituras Growth são somente-leitura e não substituem os registros das donas. Nível B (7d real) segue gate de E-01..E-03. Externo (Pedro): GSC/Bing/GBP, horário.

## Regras

- Métrica primária sempre ligada a receita ou retenção; leading metrics só para decisão rápida.
- Sem PII nos eventos; sem cookies de rastreamento (alinhado à política de privacidade).
- Guardrails: acessibilidade, PWA, privacidade e o fluxo de reserva não podem regredir.
- Amostra: com conversão base `p` e MDE relativo de 20%, `n ≈ 16·p(1−p)/(0,2p)²` por braço; `p=10%` → ~3.600 visitas/braço. Com tráfego baixo no início, medir leading metrics e revisar semanalmente em vez de parar o experimento por falta de poder.

## E-01 - Programação no HTML com links reais

- **Achado:** G-02.
- **Hipótese:** se a programação for renderizada no servidor com `<a href>`, mais pessoas (e crawlers) entram na página de sessão e mais pedidos saem da home.
- **Mudança:** `app/page.tsx` renderiza os `screenings` que já busca; `SessionSchedule` fica só com filtros/enriquecimento.
- **Primária:** pedidos criados / 100 visitas da home.
- **Secundárias:** cliques em sessão / visitas; taxa sessão → assentos → checkout.
- **Guardrails:** home funciona sem JS; LCP não piora >5%; zero erro de hidratação.
- **Instrumentação:** `page_view(path='/')`, `screening_click`.
- **Aceite:** +15% relativo na primária em 4 semanas **ou** +20% na leading metric em 2 semanas com guardrails verdes.
- **Dono:** Frontend; medição Dados.

## E-02 - Metadata de sessão + URLs no sitemap

- **Achados:** G-03, G-04, G-13.
- **Hipótese:** títulos/descrições únicos (filme + data + Tupã) e sessões no sitemap aumentam impressões e cliques orgânicos nas páginas de sessão.
- **Primária:** entradas orgânicas em `/sessao/*` por semana e pedidos atribuídos a orgânico.
- **Secundárias:** CTR médio das URLs de sessão; cobertura indexada.
- **Guardrails:** nenhum título duplicado; canonical 200; sem cloaking.
- **Instrumentação:** Search Console (depende de Pedro) + `page_view(path='/sessao/*', referrer_group='organic')`.
- **Aceite:** 100% das sessões futuras indexadas em 4 semanas e CTR de sessão ≥ baseline da home **ou** +20% entradas orgânicas.
- **Dono:** Growth (spec) + Frontend.

## E-03 - Página de reserva que reduz expiração

- **Achado:** G-11.
- **Hipótese:** contagem regressiva, "adicionar ao calendário" (.ics), compartilhar no WhatsApp com o código e CTA de instalar o PWA aumentam held → pago e o retorno à reserva.
- **Primária:** pedidos pagos / pré-reservas criadas (28 dias).
- **Secundárias:** expirados / criados; retorno a `/reserva/{id}` em 24h; instalações do PWA.
- **Guardrails:** código não exposto indevidamente (o link já usa o UUID), contagem com `aria-live="polite"`, sem PII no texto compartilhado.
- **Instrumentação:** `reservation_view`, `calendar_download`, `share_whatsapp`, `pwa_install`.
- **Aceite:** reduzir a expiração em 20% relativo com o mesmo volume **ou** aumentar o retorno em 24h em 15%.
- **Dono:** Frontend + Backend (evento).

## Fila (não iniciar antes de E-01..E-03)

- **E-04 - Lista de espera em sessão lotada:** lotado → "avise-me"; primária: reservas geradas a partir da lista.
- **E-05 - Confirmação por e-mail/WhatsApp:** primária: expiração e no-show; exige provedor.
- **E-06 - Pagamento online:** primária: pago / criado; exige gateway e decisão de Produto.

## Critério de descarte

Um experimento é encerrado sem resultado quando: (a) a instrumentação não comprova as etapas; (b) o volume mínimo não é atingido em 4 semanas e a leading metric não se move; (c) um guardrail quebra. Registrar o motivo e a decisão no relatório, nunca "no resultado".
