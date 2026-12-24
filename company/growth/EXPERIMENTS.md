# Experimentos de Growth - Meqe Cine

Pré-requisito comum: **E-00 - instrumentação (G-01)**. Sem eventos, nenhum experimento abaixo é mensurável; só existe baseline de banco (pedidos criados/pagos/expirados/cancelados), que cobre a etapa final do funil.

## Status por ticket (atualizado 2026-12-24T22:24Z)

Posição do Nível A na janela QA: AGUARDANDO (janela sem eventos/pedidos na leitura) — ver seção própria abaixo (antes de ## Regras). FE-01..06 OK/parcial conforme pareceres com RESULT_JSON; FE-05 parcial nomeado (openingHours do Pedro).

| Ticket | Dono | Estado | Código | Precisa |
|---|---|---|---|---|
| GT-FE-01 G-02 SSR hrefs | Frontend | OK (pareceres anteriores com RESULT_JSON) | FEITO | — |
| GT-FE-02 G-03 metadata | Frontend | OK fechado (meta+OG 120-155) | FEITO | — |
| GT-FE-03 sitemap+robots | Frontend | OK | FEITO | — |
| GT-FE-04 G-05 JSON-LD | Frontend | OK | FEITO | — |
| GT-FE-05 G-06 parcial | Frontend | OK parcial (openingHours do Pedro — nomeado) | FEITO | openingHours: Pedro |
| GT-FE-06 /admin noindex | Frontend | OK | FEITO | — |
| GT-FE-07 cliente/eventos | Frontend+Backend | AGUARDANDO (janela sem eventos/pedidos na leitura) (contagens na Posição abaixo; grep cliente=0) | endpoint presente | QA E2E + Dados RF-6 formais |
| GT-BE-01 POST /api/eventos | Backend | Endpoint presente; contrato divergente registrado nas sondas | FEITO (código) | Backend/QA/SEC |
| GT-DA-01 funil/RF-6 | Dados | RF-6 medido na janela QA nesta rodada (ver Posição) ou aguardando | leitura ok | Dados publicar aceite formal |
| GT-DA-02 baseline 7d | Dados | Nível B só com tráfego real | — | Dados/QA |
| GT-QA-01 regressão | QA | Janela/hold dela usada em leitura; tabela final no relatório dela | — | QA |
| GT-SEC-01 PII/CA-3 | Segurança | CA-3 nas fontes (Posição); cruzamento pendente no relatório da QA | — | Segurança/QA |

## Posição Nível A 2026-12-24T22:24Z — AGUARDANDO (janela sem eventos/pedidos na leitura)

- **Janela QA:** probe robots 3102 status=200 (segue no ar=true); leitura somente-leitura no DB isolado dela (54331 em escuta=true), sem POSTs e sem tocar a baseline dela. Porta 3000 intocada (busy=false).
- **Medido (se houver):** contagens por nome={} totalEventos=0; RF-6 7d eventos=0 pedidos=0 diff=null% (aceite Dados ≤5%: não atendido/sem base); PII scan=0; cliente grep hits=0.
- **CA-3 cruzado (fontes):** ["- Proximo: re-checar F2-1 apos fix FE; CA-3 HTTP cruzado na janela QA quando abrir.","## 2026-12-24 16:53 - Ciclo 21 (TOKEN+CA-3 tick4): EV-RL fechado (probe meu estava errado); parecer token vigente","- Feito: diagnostico EV-RL em runtime efemero novo (73 posts mesmo IP -> 60 gravados, quota=60 exata) - anomalia do ciclo 18 era bug do meu probe (enviei tupla array em vez de objeto; validador descartou certo)","## 2026-12-24 16:53 - Ciclo 20 (CA-3+TOKEN): CA-3 concluido carimbado; parecer token destrava Fatia 1"].
- **Sinais das donas:** QA=["## [2026-12-24 19:23] QA - JANELA 3102 REABERTA (anunciada antes das etapas; hold 30min) + BUG-QA-03 instrumentado; BUG-FE-LINT registrado","- Feito: o job da janela anterior morreu no restart do harness (hold nao concluido, sem JANELA FECHADA daquela rodada). REABERTA esta rodada com anuncio previo: baseline em background QA_HOLD_MS=1800000 (3102/."] Dados=["## [2026-12-24 19:24] Dados/Analytics - Ciclo 26 (RF-6 JANELA tick): sondagem datada em hold (0/0), comando pronto, capturadores ativos","- Feito: executei a sondagem da janela estendida da QA (reaberta 19:23, hold de 30min ANTES das etapas): health 3102=200; consulta unica em transacao READ ONLY na 54331 => eventos reservation_created nao-teste "].
- **Uso:** sem eventos/pedidos reais na janela na leitura desta rodada — estado AGUARDANDO; ensaios sintéticos anteriores seguem rotulados e não contam como baseline. Nível B (7d tráfego real, GT-DA-02) segue gate para E-01..E-03. GSC/GBP/openingHours com o Pedro (registrado).

## Baseline E-00 (gate)
- Nível A formal fecha com RF-6 do Dados + CA-3 cruzado registrados pelas donas sobre a janela QA com eventos reais de browser. Medições sintéticas de Growth não contam. Nível B (7d real) pré-requisito E-01..E-03. Externo (Pedro): GSC/Bing/GBP, horário.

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
