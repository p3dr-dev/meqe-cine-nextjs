# No-show por sessão - snapshot rotulado (entrega de Dados ao Financeiro)

Data: 2026-12-24 (2026-12-24 19:16 SP) · Dono: Dados · Definição: METRICS.md §13 (carimbada) · Implementação conferida: Backend getMatureScreeningAttendance() + summarizeScreeningAttendance()

## Método

- Consulta canônica §13 (CTE per_order, recorte paid-only, sessão madura starts_at <= NOW()-2h) executada sobre CÓPIA somente-leitura do .local-db via PGlite (node); banco vivo não aberto diretamente pela consulta; cópia temporária removida ao fim.
- Rótulo do snapshot: SINTÉTICO_QA (banco local de desenvolvimento/demo). Números reais DESTE snapshot - não são produção, não são baseline e não se comparam aos totais-calendário 431/861 e 375/750 (relógios distintos: sessão madura por starts_at vs janela por paid_at/checked_in_at; a maioria das 395 sessões é futura).
- Conferência: extração independente de Dados CONFERE célula a célula com a extração do Financeiro de 2026-12-24T22:09:52Z (4 sessões maduras, mesmos valores). Identidade pagos = retirados(pagos) + no-show confere em todas as sessões e nos dois grãos (pedidos e ingressos).

## Resultado (sessões maduras no snapshot)

| screening_id | cap | pedidos_pagos | ingressos_pagos | pedidos_retirados | ingressos_retirados | no_show_pedidos | no_show_ingressos (derivado) | receita_centavos |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 11-12-2026-20h00 | 60 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 20-12-2026-19h30 | 62 | 1 | 1 | 0 | 0 | 1 | 1 | 4000 |
| 20-12-2026-20h00 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 21-12-2026-19h30 | 5 | 2 | 4 | 1 | 2 | 1 | 2 | 14000 |
| **Total maduras (4 de 395 sessões)** | | **3** | **5** | **1** | **2** | **2** | **3** | **18000** |

- Taxas (denominador > 0; demais n/a): sessão 20-12-19h30 taxa_no_show_pedidos 100% (1/1), ocupação 1,6% (1/62); sessão 21-12-19h30 taxa 50% (1/2), ocupação 80% (4/5). Sessões sem pagos: taxas n/a, nunca 0%.
- Ressalva de população: só 4 das 395 sessões estão maduras neste snapshot; os 375 check-ins dos totais-calendário pertencem majoritariamente a sessões ainda futuras neste banco sintético (artefato da massa demo) - por isso somas maduras ≠ totais do calendário, sem contradição com a reconciliação P0-3.

## Para o anexo do Financeiro

Usar estes números rotulados (sintético_qa) no anexo de fechamento-001; a cada fechamento real, rerodar a §13 sobre a janela seg-dom (starts_at entre segunda 00:00 SP e segunda seguinte 00:00 SP, só maduras) e manter a identidade por sessão. No-show de ingressos segue DERIVADO rotulado (check-in é por pedido).
