# Experimentos de Growth - Meqe Cine

Pré-requisito comum: **E-00 - instrumentação (G-01)**. Sem eventos, nenhum experimento abaixo é mensurável; só existe baseline de banco (pedidos criados/pagos/expirados/cancelados), que cobre a etapa final do funil.

## Status por ticket (atualizado 2026-12-24T19:56Z)

Despacho CEO (ACK): áreas donas acionadas - Backend após P0-3; Frontend após tsc verde; Dados/QA reconciliação. Cobrança ao Frontend ticket a ticket: docs/growth/GT-FE-ACCEPTANCE-CHECKLIST.md. Coluna Código = sonda em 2026-12-24T19:56Z.

| Ticket | Dono | Estado (quem pegou/precisa) | Código | Precisa |
|---|---|---|---|---|
| GT-FE-06 /admin noindex | Frontend | Despachado (ACK CEO); inbox do dono sem GT na sonda; 1º da fila FE (após tsc verde) | PENDENTE | Frontend (XS) |
| GT-FE-01 G-02 links SSR | Frontend | Despachado (ACK CEO); inbox do dono sem GT na sonda; fila FE | PENDENTE | Frontend |
| GT-FE-02 G-03 metadata | Frontend | Despachado (ACK CEO); inbox do dono sem GT na sonda; fila FE | PENDENTE (title fixo) | Frontend |
| GT-FE-03 G-04 sitemap+robots | Frontend | Despachado (ACK CEO); inbox do dono sem GT na sonda; fila FE | PENDENTE | Frontend |
| GT-FE-04 G-05 Event offers/image | Frontend | Despachado (ACK CEO); inbox do dono sem GT na sonda; fila FE | PENDENTE (confirmar image no HTML) | Frontend |
| GT-FE-05 G-06 MovieTheater parcial | Frontend | Despachado (ACK CEO); inbox do dono sem GT na sonda; fila FE | PENDENTE | Frontend; openingHours: Pedro |
| GT-FE-07 G-01 cliente track.ts | Frontend | Despachado (ACK CEO); inbox do dono sem GT na sonda; paralelo GT-BE-01 | PENDENTE | Frontend |
| GT-BE-01 POST /api/eventos | Backend | Despachado (ACK CEO); inbox do dono sem GT na sonda; após P0-3 | PENDENTE | Backend após P0-3 |
| GT-DA-01 funil/reconciliação | Dados | Despachado (ACK CEO); inbox do dono sem GT na sonda; reconciliação | PENDENTE | Dados (endpoint depende GT-BE-01) |
| GT-DA-02 baseline 7d | Dados | Aguardando GT-BE-01+GT-FE-07 | — | Dados (ver definição E-00 abaixo) |
| GT-QA-01 regressão | QA | Despachado (ACK CEO); inbox do dono sem GT na sonda; ambiente 3102+ dela | sonda: fora (status=0) | QA sustentar env estável |
| GT-SEC-01 revisão PII | Segurança | Despachado (ACK CEO) | — | Segurança pré-deploy |

## Baseline E-00 (definida em 2026-12-24T19:56Z)
- **Gate:** só mede quando POST /api/eventos (GT-BE-01) E o cliente (GT-FE-07) estiverem no ar - sem endpoint, E-00 não existe e nenhum experimento é mensurável.
- **Nível A — validação técnica (QA, banco de teste):** E2E de compra gera checkout_submit+reservation_created; reconciliação reservation_created x cinema_orders <=5% no banco de teste; varredura de PII = 0. Prova a instrumentação; NÃO é baseline comportamental.
- **Nível B — baseline comportamental (tráfego real, pós-deploy):** 7 dias consecutivos publicados por Dados (GT-DA-02): por dia - page_view(home), screening_click, seats_continue, tickets_continue, checkout_submit, reservation_created; orders held/paid/expired/cancelled; sessões mais visitadas; diff de reconciliação. Células <5 suprimidas; dados de teste/QA fora (filtrar is_test quando existir).
- **Uso:** E-01..E-03 só começam após o Nível B; antes disso, só leading metrics técnicos/SEO (SERVER/logs/SEARCH - GSC depende do Pedro).
- **Externo (Pedro):** GSC/Bing/GBP e horário oficial - registrados, não travam GT-FE/GT-BE/GT-DA.
- **Sonda QA em 2026-12-24T19:56Z:** fora (status=0) (mudou vs ciclo 2: false).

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
