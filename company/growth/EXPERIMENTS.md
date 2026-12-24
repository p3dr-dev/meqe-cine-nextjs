# Experimentos de Growth - Meqe Cine

Pré-requisito comum: **E-00 - instrumentação (G-01)**. Sem eventos, nenhum experimento abaixo é mensurável; só existe baseline de banco (pedidos criados/pagos/expirados/cancelados), que cobre a etapa final do funil.

## Status por ticket (atualizado 2026-12-24T19:56Z)

Sequência CEO (2026-12-24): Frontend faz UI P0-3 antes dos GT-FE de SEO; Backend GT-BE-01 liberado após Dados zerar (Dados: reconciliação zero = true na sonda). Cobrança FE: docs/growth/GT-FE-ACCEPTANCE-CHECKLIST.md. Reauditoria só após GT-FE entrar. Código = sonda 2026-12-24T19:56Z (grep eventos=0 hits; UI P0-3 hits=0).

| Ticket | Dono | Estado (quem pegou/precisa) | Código | Precisa |
|---|---|---|---|---|
| GT-FE-06 /admin noindex | Frontend | Despachado; fila FE após UI P0-3 (ordem CEO) - GT-FE só após essa entrega; 1º GT-FE (XS) | FEITO | Frontend após UI P0-3 |
| GT-FE-01 G-02 links SSR | Frontend | Despachado; fila FE após UI P0-3 (ordem CEO) - GT-FE só após essa entrega | PENDENTE | Frontend após UI P0-3 |
| GT-FE-02 G-03 metadata | Frontend | Despachado; fila FE após UI P0-3 (ordem CEO) - GT-FE só após essa entrega | PENDENTE (title fixo) | Frontend após UI P0-3 |
| GT-FE-03 G-04 sitemap+robots | Frontend | Despachado; fila FE após UI P0-3 (ordem CEO) - GT-FE só após essa entrega | PENDENTE | Frontend após UI P0-3 |
| GT-FE-04 G-05 Event offers/image | Frontend | Despachado; fila FE após UI P0-3 (ordem CEO) - GT-FE só após essa entrega | PENDENTE (confirmar image no HTML) | Frontend após UI P0-3 |
| GT-FE-05 G-06 MovieTheater parcial | Frontend | Despachado; fila FE após UI P0-3 (ordem CEO) - GT-FE só após essa entrega | PENDENTE | Frontend; openingHours: Pedro |
| GT-FE-07 G-01 cliente track.ts | Frontend | Despachado; fila FE após UI P0-3 (ordem CEO) - GT-FE só após essa entrega; paralelo GT-BE-01 | PENDENTE | Frontend (E2E depende GT-BE-01) |
| GT-BE-01 POST /api/eventos | Backend | Despachado; liberado após Dados zerar — condição cumprida (Dados: reconciliação zero) | PENDENTE | Backend |
| GT-DA-01 funil/reconciliação | Dados | Reconciliação Dados (zero na sonda); endpoint depende GT-BE-01 | PENDENTE | Dados |
| GT-DA-02 baseline 7d | Dados | Aguardando GT-BE-01+GT-FE-07 (gate E-00) | — | Dados após ambos |
| GT-QA-01 regressão | QA | Despachado; reauditoria SÓ após GT-FE entrar (ordem CEO) | — (não executada) | QA: env 3102+ quando GT-FE entregar |
| GT-SEC-01 revisão PII | Segurança | Despachado (ACK CEO); pré-deploy | — | Segurança quando BE-01/FE-07 entregarem |

## Baseline E-00 (gate inalterado)
- Só mede com POST /api/eventos (GT-BE-01) + cliente (GT-FE-07) no ar. Nível A (QA técnica, reconciliação <=5%) não é baseline; Nível B (7d tráfego real, GT-DA-02) é o pré-requisito de E-01..E-03.
- Externo (Pedro): GSC/Bing/GBP, horário oficial - registrados, não travam.
- GT-FE no código: 1/7 itens com sinal de entrega ({"fe06":true,"fe03":false,"fe01":false,"fe02titleFixo":true,"fe04":false,"fe05":false,"fe07":false,"be01":false,"da01":false}) - reauditoria não executada neste ciclo por ordem (só após GT-FE entrar).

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
