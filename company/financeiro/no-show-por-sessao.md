# Indicadores de no-show por sessao (a partir do check-in por pedido) - PROXIMA ALAVANCA

Status: ESPECIFICACAO Financeiro (24/12/2026) | Definicoes canonicas: Dados (METRICS secoes 2-3: no_show por pedido, sessao iniciada ha >2h) | Implementacao/extracao: Backend/Dados sob ordem do CEO | Sem numeros por sessao ainda (so agregados)
Base: check-in hoje e por PEDIDO (cinema_orders.checked_in_at, migration 0005; booking.ts check-in grava no pedido) - ingresso retirado deriva dos itens do pedido.

## 1. Por que por sessao (e nao 431-375)
No-show agregado nao sai da subtracao de agregados: pedidos pagos contam por paid_at, retirados por checked_in_at, e cada sessao tem seu relogio (starts_at). A unidade correta e a SESSAO madura. Receita de sessao cheia com no-show alto = assento pago nao usado (sem reembolso na proposta vigente); sessao vazia com no-show baixo = problema de demanda, nao de comparecimento. Separar os dois muda a decisao (programacao/horario/reminder).

## 2. Definicoes por sessao (screening_id) - somente sessoes MADURAS
Sessao madura = starts_at <= NOW() - 2h (mesma regra temporal do no_show canonico do Dados). Apos 2h presume-se portaria encerrada para aquela sessao.
| Indicador | Formula (so pedidos paid da sessao, itens via cinema_order_items) |
|---|---|
| pedidos_pagos_sessao | COUNT orders paid da sessao |
| ingressos_pagos_sessao | COUNT itens desses pedidos (= paidTickets da sessao) |
| pedidos_retirados_sessao | COUNT pedidos pagos da sessao com checked_in_at nao nulo |
| ingressos_retirados_sessao | COUNT itens dos pedidos retirados (= checkedInTickets da sessao) |
| no_show_pedidos_sessao | pedidos_pagos_sessao - pedidos_retirados_sessao (paid, checked_in_at nulo, sessao madura) |
| no_show_ingressos_sessao | itens dos pedidos no-show (DERIVADO - Dados valida antes de virar metrica oficial) |
| taxa_no_show_pedidos | no_show_pedidos_sessao / pedidos_pagos_sessao (denominador 0 => n/a, nunca 0%) |
| taxa_retirada_pedidos | pedidos_retirados_sessao / pedidos_pagos_sessao |
Identidade de conferencia (sessao madura): pagos = retirados_pagos + no_show_pedidos. Se nao fechar, ha retirada sem pagamento (incidente Q-CANON-4 retirados_nao_pagos), check-in tardio ou sessao nao madura misturada - investigar, nunca ajustar.
Aviso de definicao: pedidos_retirados canonico do relatorio nao filtra status (spec P0-3); para no-show o recorte e so paid - manter as duas leituras rotuladas lado a lado.

## 3. Template por sessao (1 linha por sessao madura da semana)
screening_id, starts_at, capacidade, pedidos_pagos, ingressos_pagos, pedidos_retirados, ingressos_retirados, no_show_pedidos, no_show_ingressos_derivado, taxa_no_show_pedidos, taxa_retirada_pedidos, ocupacao_sessao, receita_sessao_centavos
Agregado semanal = soma SO das sessoes maduras (nunca diferenca de agregados paid_at x checked_in_at). Sessoes nao maduras entram como pendentes_aglomerado, fora da taxa.

## 4. Uso financeiro/produto (sem overbooking)
- Ranking semanal: top 5 receita e cauda (ocupacao <10% ou taxa_no_show alta) - cruza com pauta do WEEKLY-REVIEW do Dados (serie por sessao).
- Receita em risco de comparecimento nao e receita perdida (pedido pago); nao-show alto em sessao lotada sinaliza liberaçao tardia de assentos nao retirados (decisao Produto/Backend, ex. regra de hold - nao e alavanca de preco).
- Lembrete ao cliente antes da sessao e decisao Suporte/Produto/CEO; Financeiro so mede antes/depois pela taxa por sessao.

## 5. O que falta para rodar (bloqueios honestos)
- Extracao por screening_id (consulta Backend/Dados ou campo no relatorio diario - hoje o resumo agrega periodo, nao sessao): entra como extensao da spec de automacao (AC-F03 ja preve fronteira de 2h).
- Exemplo trabalhado so apos a primeira extracao por sessao com dados novos; com os agregados atuais (431/861, 375/750) e impossivel derivar taxa por sessao - nao fabricar.
- no_show por ingresso segue DERIVADO ate o Dados carimbar a definicao (hoje canonico e por pedido).
