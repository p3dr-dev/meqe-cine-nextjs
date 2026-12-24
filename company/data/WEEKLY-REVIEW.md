# Revisão semanal de dados - Meqe Cine

Dono: Head de Dados/Analytics (`dados`) · Cadência: toda segunda · Fuso: America/Sao_Paulo · Insumos: painel `/admin`, `company/data/METRICS.md`, relatórios das áreas · Saída: 1 página no relatório semanal + decisão registrada no BOARD pelo CEO.

## Regras

- Nenhum número sem query e sem reconciliação (`METRICS.md` §7.1 e §11 - P0-3 pedidos x ingressos). Divergência painel/CSV x SQL > 0 em qualquer célula é incidente, não arredondamento.
- Toda semana publica a janela exata (fuso America/Sao_Paulo, início/fim) junto de cada número; número sem janela não entra na pauta.
- Definição de métrica só muda em `METRICS.md` e no relatório da semana.
- Sem 2 semanas de baseline, o objetivo é achar baseline, não otimizar.
- Meta não se inventa: baseline primeiro, meta depois, com hipótese explícita.
- Pedidos de teste/E2E não entram - depende do marcador `source`/`is_test` (`METRICS.md` §10).

## Pauta (1 página)

1. **Norte** - ingressos pagos na semana (seg-dom SP) vs semana anterior vs baseline.
2. **Apoio** - conversão corrente e madura; ocupação por capacidade e média por sessão; taxa de expiração; mix de meia; ticket médio; no-show.
3. **Guardrails** - reconciliação, meia acima da cota, pedidos de teste marcados, receita × assentos vendidos.
4. **Série por sessão** - top 5 por receita e cauda (sessões sem venda ou ocupação < 10%) com ingressos, meias, retirados e no-show.
5. **Funil G-01** (quando existir) - etapa a etapa e `reservation_created` × `cinema_orders` (diferença ≤ 5%).
6. **Insight e decisão** - o maior insight, a decisão, o dono e o prazo.
7. **Perguntas em aberto** - o que o CEO precisa decidir.

## Template da semana

| Campo | Valor |
|---|---|
| Semana (seg-dom SP) | AAAA-MM-DD a AAAA-MM-DD |
| Janela das queries (Q-CANON-1 $1/$2) | |
| Norte: ingressos pagos | |
| vs semana anterior | |
| Receita realizada (centavos) | |
| Pedidos pagos | |
| Ingressos pagos | |
| Pedidos retirados | |
| Ingressos retirados | |
| Conversão corrente / madura | |
| Ocupação por capacidade / média por sessão | |
| Mix de meia | |
| No-show (pagos sem check-in) | |
| Reconciliação §7.1 (violações) | |
| Reconciliação P0-3 §11 Q-CANON-4 (violações) | |
| Divergência painel/CSV x SQL (por coluna) | |
| Maior insight | |
| Decisão da semana | |
| Dono / prazo | |

## Queries

- Integridade: `METRICS.md` §7.1.
- Série diária por ingresso, funil, ocupação, no-show, recompra e série por sessão: `METRICS.md` §7.2.
- Reconciliação P0-3 (pedidos x ingressos, 6 colunas canônicas): `METRICS.md` §11 (Q-CANON-1 série, Q-CANON-2 agregado, Q-CANON-3 resumo, Q-CANON-4 integridade) + automatizada em `company/data/reconcile-p03.mjs` (§11.9; aceite = divergência zero, exit 0).
- Resumo do painel: `/api/admin/resumo?periodo=today|week|all`; relatório: `/api/admin/relatorio?dias=7&format=csv`.
- Funil P0-1 (quando GT-BE-01 entregar): reconciliação RF-6 em `company/data/FUNNEL-RECONCILIATION.md` + automatizada em `company/data/reconcile-funnel.mjs` (aceite diffPct <= 5%).

## Bloco Financeiro (preenchimento: Financeiro; definições: Dados)

Ritual dono: Financeiro (`company/financeiro/fechamento-semanal.md`, seg 10h SP, semana seg-dom anterior). Dados fecha este bloco do template; o Financeiro preenche os valores e assina. Tolerância zero: divergência > R$ 0,00 não assina fechamento (§11.7 + integridade §7.1).

| Campo (Financeiro) | Valor | Fonte canônica |
|---|---|---|
| Receita realizada bruta (centavos) | | Q-CANON-2/3 (paid_at) |
| Pedidos pagos / ingressos pagos | | Q-CANON-1/3 |
| Ticket médio por pedido (centavos) | | receita / pedidos pagos |
| Preço médio por ingresso (centavos) | | receita / ingressos pagos |
| Assentos por pedido | | ingressos / pedidos |
| Mix de meia (nº e %) | | itens paid por ticket_type |
| Pedidos/ingressos retirados (checkedInOrders/checkedInTickets pos-B3); no-show (ingressos rotulado DERIVADO) | | Q-CANON-1/3 + resumo B3 (checked_in_at); no-show METRICS §13 |
| Estornos/chargebacks; receita líquida | | hoje nao_representado (sem refunded) - nunca tratar como zero |
| Conferência de caixa (sistema x balão/gateway) | | divergencia deve ser 0 |
| Assinatura Financeiro + semana ISO | | seg 10h SP |

## Checklist de publicação (antes de qualquer número sair)

- [ ] Janela SP registrada (início/fim e $1/$2 da Q-CANON-1) e idêntica entre SQL, painel e CSV.
- [ ] Q-CANON-4 e §7.1 rodadas: todas as violações = 0 (senão: incidente registrado, número não publicado).
- [ ] Painel/CSV x SQL conferidos célula a célula nas 6 colunas canônicas: divergência = 0 por coluna (após entrega do Backend P0-3; antes, divergência esperada registrada em `METRICS.md` §11.7).
- [ ] Pedidos de teste excluídos - só vale quando `source`/`is_test` existir no pedido (item P1 próprio: especificação Dados em `P1-SOURCE-IS-TEST.md`, detalhamento de Produto pendente); até lá, toda semana declara explicitamente se o banco é real ou sintético/e2e.
- [ ] 1 página preenchida (norte, apoio, guardrails, insight, decisão, dono/prazo) e decisão levada ao CEO para o BOARD.

## Registro semanal (append-only, mais recente no topo)

(preencher toda segunda. Primeira semana com dado real de bilheteria vira a baseline da métrica-norte - `METRICS.md` §4; semana sintética/e2e é ensaio do ritual, nunca baseline.)

| Semana | Norte (ingressos pagos) | Divergência P0-3 | Decisão |
|---|---|---|---|
| 2026-12-21 a 2026-12-27 (parcial ate 24/12, SINTETICO) | 512 (256 pedidos pagos; receita 1.654.000 centavos) | 0 | Ensaio do ritual - Financeiro fecha a semana real seg 10h; semana anterior (14-20/12, sintetica): 154 ingressos, 77 pedidos, 474.000 centavos |

**Carimbo Dados (2026-12-24):** semana reconciliada com divergência P0-3 = 0 (SQL x API pós-B3, ciclo 10) e fechamento-001 do Financeiro assinado sobre os mesmos números (13d sintetico_qa; assinatura_dados no fechamentos-preenchidos.csv). Anexo de no-show por sessão: definição carimbada em METRICS §13; números pendentes da extração do Backend (Financeiro preenche ao receber).