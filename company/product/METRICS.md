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
- **Sem meta absoluta antes de 4 semanas de linha de base.** O guardrail atual "Conflito de assento < 2 por 100 pré-reservas" não muda de valor nesta edição, mas o denominador é enviesado (tentativa que falha com 409 não cria pré-reserva). Proposta a Dados/CEO: trocar o denominador para tentativas de POST /api/pedidos ao adotar a definição acima.
- **Divergência de relatório (P0-3):** diferença absoluta entre painel/CSV e a consulta canônica de Dados igual a zero por dia e no período de 7 dias; cobertura de rótulos "ingressos" derivados dos itens igual a 100% (spec P0-3, seção 6).

## Regras de dados
- Fuso America/Sao_Paulo; semana de segunda a domingo.
- Excluir pedidos de teste/E2E (precisam ser marcados — aceite de P0-1).
- Nunca guardar PII em evento; só ids pseudônimos e agregados.
- Uma métrica só muda de definição com registro neste arquivo e no relatório da semana.

## Ritual semanal
- Toda segunda: 1 página no relatório com norte, 3 de apoio, guardrails, maior insight e a decisão da semana.
- Sem linha de base por 2 semanas, o objetivo é achar a linha de base, não otimizar.