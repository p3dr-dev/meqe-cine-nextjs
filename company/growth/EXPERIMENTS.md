# Experimentos de Growth - Meqe Cine

Pré-requisito comum: **E-00 - instrumentação (G-01)**. Sem eventos, nenhum experimento abaixo é mensurável; só existe baseline de banco (pedidos criados/pagos/expirados/cancelados), que cobre a etapa final do funil.

## Status por ticket (atualizado 2026-12-24T22:13Z)

Parecer final consolidado GT-FE-01..06 (rerun RESULT_JSON, copia efemera propria :3106 v5 corrigido (encerrada; portas livres={"app3106":false,"db54332":false}; 3000 busy=false)) em REVIEWS.md; saída completa em reaudit-output.json. Nível A: sondas de endpoint na cópia descartável={"validPageViewStatus":204,"unknownNameStatus":204,"oversizedStatus":204,"dbCheckError":"dbUrl is not defined"} — fechamento depende CA-3/SEC + E2E QA + reconciliação Dados (não declarado por Growth).

| Ticket | Dono | Estado | Código | Precisa |
|---|---|---|---|---|
| GT-FE-01 G-02 SSR hrefs | Frontend | Parecer final rerun 2026-12-24T22:13Z: OK (únicos=4/undefined; faltantes=[]) | FEITO | — |
| GT-FE-02 G-03 metadata | Frontend | Parecer final: OK (desc 155/152) | FEITO | — |
| GT-FE-03 sitemap+robots | Frontend | Parecer final: OK | FEITO | — |
| GT-FE-04 G-05 JSON-LD | Frontend | Parecer final: OK | FEITO | — |
| GT-FE-05 G-06 parcial | Frontend | Parecer final: OK parcial (openingHours do Pedro — nomeado) | FEITO | openingHours: Pedro (nomeado) |
| GT-FE-06 /admin noindex | Frontend | Parecer final: OK | FEITO | — |
| GT-FE-07 G-01 cliente | Frontend | Fora desta reauditoria (após cliente) | presente no código | FE+QA E2E (Nível A) |
| GT-BE-01 POST /api/eventos | Backend | Sondas efêmera acima; validar E2E/QA/SEC | FEITO (código) | Backend/QA/SEC |
| GT-DA-01 funil | Dados | Depende validação GT-BE-01 + reconciliação | PENDENTE | Dados |
| GT-DA-02 baseline 7d | Dados | Gate E-00 A (CA-3+E2E+reconciliação) / B (7d real) | — | Dados/QA/SEC |
| GT-QA-01 regressão | QA | Tabela final dela; E2E eventos p/ Nível A | — | QA fechar tabela+E2E |
| GT-SEC-01 PII/CA-3 | Segurança | CA-3 como gate do Nível A | — | Segurança |

## Baseline E-00 (gate)
- Nível A fecha só com evidência das áreas donas (CA-3 + E2E QA + reconciliação ≤5% + varredura PII). Nível B (7d real) pré-requisito E-01..E-03. Externo (Pedro): GSC/Bing/GBP, horário.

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
