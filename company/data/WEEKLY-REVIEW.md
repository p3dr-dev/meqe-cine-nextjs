# Revisão semanal de dados - Meqe Cine

Dono: Head de Dados/Analytics (`dados`) · Cadência: toda segunda · Fuso: America/Sao_Paulo · Insumos: painel `/admin`, `company/data/METRICS.md`, relatórios das áreas · Saída: 1 página no relatório semanal + decisão registrada no BOARD pelo CEO.

## Regras

- Nenhum número sem query e sem reconciliação (`METRICS.md` §7.1). Divergência > 0 é incidente, não arredondamento.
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
| Semana | AAAA-MM-DD a AAAA-MM-DD |
| Norte: ingressos pagos | |
| vs semana anterior | |
| Receita realizada (R$) | |
| Pedidos pagos / ingressos pagos | |
| Conversão corrente / madura | |
| Ocupação por capacidade / média por sessão | |
| Mix de meia | |
| No-show (pagos sem check-in) | |
| Reconciliação (violações) | |
| Maior insight | |
| Decisão da semana | |
| Dono / prazo | |

## Queries

- Integridade: `METRICS.md` §7.1.
- Série diária por ingresso, funil, ocupação, no-show, recompra e série por sessão: `METRICS.md` §7.2.
- Resumo do painel: `/api/admin/resumo?periodo=today|week|all`; relatório: `/api/admin/relatorio?dias=7&format=csv`.

## Registro semanal (append-only, mais recente no topo)

(preencher toda segunda)