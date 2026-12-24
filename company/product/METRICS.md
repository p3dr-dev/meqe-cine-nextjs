# Métricas de Produto - Meqe Cine

Dono: Head de Produto (CPO) · Atualizado: 2026-12-23 19:10
Ritual: leitura semanal toda segunda; se uma métrica mudar de prioridade, a decisão vai para o BOARD.

## Métrica-norte

**Ingressos pagos por semana** — assentos em pedidos pagos.

- **Por quê:** mede valor real entregue (pessoa com ingresso pago), não vaidade de visita nem pedido não pago.
- **Fórmula:** `COUNT(cinema_order_items)` de pedidos com `status = 'paid'`, agrupado pela semana (segunda a domingo) de `paid_at`, fuso America/Sao_Paulo.
- **Fonte hoje:** Postgres (`cinema_orders`, `cinema_order_items`). Depois: eventos de P0-1 + banco.
- **Linha de base:** a medir na primeira semana completa.
- **Meta:** +20% em 90 dias após a linha de base (hipótese; recalibrar com 2 semanas de dados).

## Métricas de apoio

1. **Conversão da pré-reserva em pagamento** — pedidos pagos / pedidos criados na mesma coorte semanal (pedidos ainda ativos entram no denominador e são ajustados uma semana depois).
   - **Por quê:** mede a fricção da jornada (hold curto, falta de pagamento online, erros).
   - **Meta:** após P0-2, expiração < 20%; após P1-1, conversão ≥ 60% (hipótese).
2. **Ocupação média por sessão** — assentos pagos / capacidade das sessões já realizadas, ponderado por sessão.
   - **Por quê:** mede demanda por sessão e se a programação está certa.
   - **Meta:** ≥ 50% nos fins de semana; +10 p.p. no geral.
3. **Taxa de expiração de pré-reservas** — expiradas / criadas na semana.
   - **Por quê:** guardrail de fricção/abandono; se sobe, algo quebrou (hold, pagamento, fila).
   - **Meta:** ≤ 15% (ou −30% vs linha de base).

## Guardrails (alarme, não meta)

| Métrica | Fórmula | Limite |
|---|---|---|
| Conflito de assento | respostas 409 `SEATS_UNAVAILABLE` / 100 pré-reservas | < 2 |
| Erros do servidor | 5xx / requisições da jornada | < 0,5% |
| Latência da criação | p95 de `POST /api/pedidos` | < 2,5 s |
| Cancelamentos | canceladas / criadas | < 10% |
| No-show | pagos sem check-in após a sessão | a medir no primeiro trimestre |

### Métricas de entrega das specs P1-8 e P0-3 (2026-12-24)

- **Conflito no checkout (P1-8):** tentativas de POST /api/pedidos com 409 SEATS_UNAVAILABLE divididas por todas as tentativas de POST /api/pedidos na semana. Interino: contagem agregada de status no servidor, sem PII. Definitivo: evento de P0-1 na allowlist, só categoria e contagens, nunca código de assento.
- **Recuperação de conflito:** conflitos SEATS_UNAVAILABLE que terminam em pedido criado após reenvio na mesma sessão de checkout, divididos pelos conflitos SEATS. **Abandono pós-409** é o complemento (conflito sem pedido criado na sessão). Diagnóstico: tempo mediano entre o primeiro 409 e o pedido criado, quando P0-1 fornecer os eventos.
- **Sem meta absoluta antes de 4 semanas de linha de base. Autoridade da definição: Dados.** Conferência com company/data/METRICS.md (seção 10): Dados não publica fórmula nem limiar próprios para conflito - apenas registra que os guardrails de Produto dependem de instrumentação (lacunas G2/G10). A leitura do ciclo 2 de Produto (409 por 100 pré-reservas, limite < 2) fica, portanto, como proposta não ratificada, com denominador reconhecidamente enviesado (tentativa que falha com 409 não cria pré-reserva). Produto registra; Dados define fórmula, janela e limiar antes de qualquer uso como meta.
- **Divergência de relatório (P0-3):** diferença absoluta entre painel/CSV e a consulta canônica de Dados igual a zero por dia e no período de 7 dias; cobertura de rótulos "ingressos" derivados dos itens igual a 100% (spec P0-3, seção 6).
- **Status medido (2026-12-24, Dados ciclo 6):** divergência = 0 por coluna na janela canônica 2026-12-12+13 dias SP sobre cópia local (receita 2.716.000 centavos; pagos 431 pedidos/861 ingressos; retirados 375 pedidos/750 ingressos; Q-CANON-4 0/0/0; API HTTP x SQL com RECON_ACEITE SIM). É medição de aceite sobre o dataset local sintético, não baseline de produção, e segue sem filtro is_test até o item P1-9 entrar.


#### Como medir o aceite (fonte, numerador e zero esperado)

P0-3: CA-1/CA-2 medem pela API/painel contra a consulta canônica de Dados na mesma janela America/Sao_Paulo (pedidos de cinema_orders, ingressos de cinema_order_items): aceite é divergência zero por célula, no dataset canônico local (431/861 pagos, 375/750 retirados) ou no seed determinístico da QA com pedido de 1 assento (CA-8). CA-3 mede o CSV parseado contra essa mesma consulta (header de 6 colunas e valores linha a linha). CA-4 mede a auditoria de rótulos: 100% dos textos "ingressos" derivados de itens, evidenciada por grep listado. CA-5 mede as bordas de dia/7 dias no fuso de São Paulo. CA-6 mede os comandos da QA com exit e linhas novas de check no log (lint, tipos, unit, E2E, UI, offline, sempre em runtime isolado 3100+).
P1-8: taxa de conflito (fórmula de Produto a ratificar por Dados) = 409 SEATS_UNAVAILABLE / tentativas de POST /api/pedidos na semana (interino: agregado de status sem PII; definitivo: evento P0-1 com só categoria/contagens). Recuperação = conflitos com pedido criado após reenvio na mesma sessão de checkout / conflitos; abandono pós-409 é o complemento e só é mensurável em produção com a sessão anônima de P0-1 - sem ela, o aceite é funcional (corrida de dois clientes na UI): exatamente um pedido criado, payload sem assento perdido, duplicados por chave de idempotência = 0. A11y/responsivo medem-se por checklist de teclado/leitor de tela e pela suíte responsiva, não por contagem de cliques. PII em evento/log tem zero esperado em auditoria de amostra.

## Regras de dados
- Fuso America/Sao_Paulo; semana de segunda a domingo.
- Excluir pedidos de teste/E2E (precisam ser marcados — aceite de P0-1).
- Nunca guardar PII em evento; só ids pseudônimos e agregados.
- Uma métrica só muda de definição com registro neste arquivo e no relatório da semana.

## Ritual semanal
- Toda segunda: 1 página no relatório com norte, 3 de apoio, guardrails, maior insight e a decisão da semana.
- Sem linha de base por 2 semanas, o objetivo é achar a linha de base, não otimizar.