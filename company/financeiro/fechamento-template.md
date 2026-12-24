# Template de fechamento semanal - Financeiro x Dados (ciclo 2)

Status: PRONTO PARA USO pos-P0-3/B3 (24/12/2026) - Dados reconciliou API/SQL divergencia zero 24/12 16:54 (METRICS 11.7); resumo do painel agora expoe checkedInOrders/checkedInTickets (B3 entregue, BOARD 19:57Z; booking.ts:330-341) e o relatorio diario do painel ja os exibe (AdminDashboard.tsx:785-786). Limitacao conhecida: os cards KPI do resumo no Frontend tipam so paidOrders/paidTickets/revenueCents (AdminDashboard.tsx:153,356) - retirados se conferem no relatorio diario/API, nao no card KPI
Fonte normativa: company/data/METRICS.md (secoes 2, 3 e 11/Q-CANON) | Ritual: fechamento-semanal.md | Pauta da reuniao semanal: company/data/WEEKLY-REVIEW.md (este template e a folha numerica que alimenta a pauta de 1 pagina do Dados)
Arquivo irmao: fechamento-template.csv (mesmas colunas, uma linha por semana, dinheiro sempre em centavos)

## Como usar (15 min, toda segunda 10h SP)
1. Copie a linha do CSV para a semana seg-dom anterior (America/Sao_Paulo). Nunca edite o header.
2. Preencha direto do painel: API /api/admin/resumo (campos da secao Fonte direta) + serie diaria do relatorio (7 dias seg-dom somados). ATENCAO janela: periodo=week no resumo e a semana ISO CORRENTE aberta (date_trunc('week', NOW() SP) sem teto, booking.ts:355-360) - na segunda 10h ele aponta para a semana nova, nao para a fechada. Para fechar seg-dom passado, some a serie diaria dos 7 dias (mesmos campos); use o resumo week so como conferencia se capturado dentro da semana.
3. O valor *_relatorio_api continua sendo so para divergencia (painel x SQL/manual) - pos-B3 ele usa a mesma definicao canonica (checkedInTickets).
4. Calcule divergencias. Qualquer divergencia != 0 = fechamento NAO assinado: abrir item no inbox do CEO. (A divergencia -375 pre-P0-3 e historica; pos-entrega a meta e zero - ver validacao abaixo.)
   Declaracao obrigatoria ate existir source/is_test (proposta do Dados pendente de aprovacao do CEO): escreva nas assinaturas se o banco da semana e real ou sintetico/e2e.
5. Financeiro assina; Dados confere definicoes e carimba "confere"; divergencia ou decisao vai para company/inbox/ceo/financeiro.md.

## Campos (definicao canonica do Dados)
| Campo | Definicao | Fonte |
|---|---|---|
| receita_realizada_centavos | SUM(total_cents) status=paid, por paid_at na semana (caixa) | AdminSummary.revenueCents (booking.ts:341,392) via /api/admin/resumo |
| pedidos_pagos | COUNT pedidos paid (mesmo filtro) | cinema_orders |
| ingressos_pagos | COUNT itens de pedidos paid | AdminSummary.paidTickets (booking.ts:336,389); CSV canonico 6 colunas (lib/shared/csv.ts:50-54,65) |
| meias_pagas / mix_meia | COUNT itens half / ingressos_pagos | itens paid |
| preco_medio_ingresso_centavos | receita / ingressos_pagos | derivada |
| ticket_medio_pedido_centavos | receita / pedidos_pagos | derivada |
| assentos_por_pedido | ingressos_pagos / pedidos_pagos | derivada |
| pedidos_retirados | COUNT orders com checked_in_at na semana | AdminSummary.checkedInOrders (booking.ts:338,390 - pos-B3); exibido no relatorio diario (AdminDashboard.tsx:785) |
| ingressos_retirados (canonico) | COUNT itens dos pedidos retirados | AdminSummary.checkedInTickets (booking.ts:340,391 - itens, nunca COUNT de pedidos); SQL Q-CANON METRICS secao 11 |
| ingressos_retirados_relatorio_api | checkedInTickets do relatorio diario/CSV (mesma definicao pos-B3) | serie diaria + CSV (csv.ts:54,65) - so para divergencia painel x API x SQL |
| no_show_pedidos | paid, sessao iniciada ha >2h, checked_in_at nulo | cinema_orders (definicao atual do Dados, por pedido) |
| no_show_ingressos_derivado | itens dos pedidos no-show (PROPOSTA de derivacao - Dados valida) | itens dos pedidos acima |
| ocupacao_agregada | SUM(vendidos)/SUM(capacidade) das sessoes da janela | cinema_seats + cinema_screenings |
| estornos/chargebacks/receita_liquida | hoje: sistema nao representa estorno (sem refunded); pos-gateway: relatorio do provedor | balcao manual hoje; gateway depois |
| caixa_balcao_conferido / divergencia_caixa | dinheiro+Pix do balcao contados x receita do sistema | contagem fisica seg 10h |

## Fonte direta do painel (pos-B3) - mapeamento campo a campo
| Template | AdminSummary (/api/admin/resumo) | Serie diaria/CSV | Painel (AdminDashboard) |
|---|---|---|---|
| receita_realizada_centavos | revenueCents | revenueCents/dia | relatorio diario:782 |
| pedidos_pagos | paidOrders | paidOrders/dia | relatorio diario:783; KPI:795 |
| ingressos_pagos | paidTickets | paidTickets/dia | relatorio diario:784; KPI:796 |
| pedidos_retirados | checkedInOrders | checkedInOrders/dia | relatorio diario:785 |
| ingressos_retirados_canonico | checkedInTickets | checkedInTickets/dia | relatorio diario:786 |
Fechamento seg 10h (semana FECHADA): somar os 7 dias seg-dom da serie diaria. periodo=week do resumo = semana corrente aberta (booking.ts:358) - conferencia apenas se capturado dentro da semana; a automacao (spec do Backend) deve aceitar janela explicita seg-dom.

## Dois relogios - nao misturar (erro mais caro do fechamento)
- Visao CAIXA (semana do pagamento): receita_realizada, pedidos_pagos, ingressos_pagos - tudo por paid_at.
- Visao RETIRADA (semana do check-in): pedidos_retirados, ingressos_retirados - tudo por checked_in_at.
- Visao SESSAO (semana da exibicao): receita_por_sessao, ocupacao, no_show - quem comprou antes e assistiu agora cai aqui, nao na caixa da semana.
Por isso vendidos != retirados na mesma semana sem explicar a fila de sessoes futuras/passadas. O template cruza as tres visoes; nao force igualdade entre relogios diferentes.

## Reconciliacao obrigatoria (tolerancia zero)
1. receita x itens: SUM(total_cents paid) == SUM(price_cents dos itens paid) por pedido (queries 7.1 do Dados).
2. vendidos x retirados: ingressos_retirados_canonico <= ingressos_pagos da coorte da sessao (por sessao, nao por semana de pagamento).
3. no-show confere: pagos da sessao - retirados da sessao - no_show_pedidos == 0 (sessao iniciada ha >2h).
4. caixa: receita_realizada - caixa_conferido == 0; divergencia vira item com dono e prazo, nunca ajuste silencioso.

## Exemplo de validacao (so o benchmark do Dados - NAO e producao)
Banco local QA/sintetico, janela completa (METRICS secao 11.7, reconciliacao do Dados 24/12 16:54): 431 pedidos pagos = 861 ingressos; 375 pedidos retirados = 750 ingressos; receita 2.716.000 centavos (R$ 27.160,00); diffs=0 celula a celula SQL x API nos 13 dias.
Historico pre-P0-3: relatorio mostrava 375 onde o canonico era 750 (-375, -50,0%). Hoje o template certo reproduz os totais do Dados com divergencia zero; divergencia != 0 em semana real e incidente.
Exemplo carimbado completo (pos-B3, nomes finais da API): ver fechamento-001-2026-12-12-13dias.md - paidOrders=431, paidTickets=861, checkedInOrders=375, checkedInTickets=750, revenueCents=2716000 (divergencia 0 do Dados; base QA sintetica rotulada, janela 13 dias - referencia de preenchimento, nao semana ISO real).

## Anexo no-show por sessao (preenchido na extracao do snapshot em 24/12/2026; proximas semanas rerodar a extracao)
Definicao: company/financeiro/no-show-por-sessao.md (alinhada ao Dados: no_show por pedido, sessao madura = iniciada ha >2h). O check-in hoje grava no PEDIDO (checked_in_at); retirados/no-show por ingresso derivam dos itens daquele pedido.
Regras do anexo:
- 1 linha por sessao madura da semana; sessao nao madura entra como pendente (fora das taxas).
- Pedidos (definicao canonica do Dados): pedidos_pagos/retirados/no_show contam pedidos paid da sessao (no_show = paid, sessao iniciada ha >2h, checked_in_at nulo).
- Ingressos por sessao (derivados do check-in por pedido): ingressos_pagos_sessao = itens dos pedidos paid da sessao; ingressos_retirados_sessao = itens dos pedidos retirados (pagos) da sessao; no_show_ingressos_derivado = ingressos_pagos_sessao - ingressos_retirados_sessao; taxa_no_show_ingressos_derivada = essa diferenca / ingressos_pagos_sessao (DERIVADO ate o Dados carimbar tambem em ingressos).
- Identidade por sessao madura: pedidos_pagos = pedidos_retirados_pagos + no_show_pedidos. Agregado semanal = soma das sessoes maduras - NUNCA paid_at menos checked_in_at de agregados (431-375 nao e no-show).
- Snapshot carimbado de referencia (fechamento-001, QA sintetico 13 dias): pedidos 431 pagos x 375 retirados e ingressos 861 pagos x 750 retirados sao TOTAIS reconciliados (divergencia 0 do Dados) - NAO sao taxa de nenhuma sessao e nao preenchem o anexo.
- PREENCHIDO em 24/12/2026 pela extracao do Backend (getMatureScreeningAttendance, booking.ts:418-464; taxas lib/shared/attendance.ts) executada somente-leitura sobre COPIA do snapshot .local-db (QA sintetico rotulado) as 2026-12-24T22:09:52Z. So sessoes maduras (starts_at ha >2h): 4 de 395 cadastradas - o restante e futuro na base, por isso as somas maduras abaixo NAO comparatem com os totais-calendario 431/861 (relogios/coortes diferentes). pedidos_retirados aqui e o recorte PAID-ONLY do no-show (booking.ts:403-404), diferente do checkedInOrders canonico sem filtro de status.

| screening_id | starts_at | capacidade | pedidos_pagos | ingressos_pagos | pedidos_retirados | ingressos_retirados | no_show_pedidos | no_show_ingressos_derivado | taxa_no_show_pedidos | taxa_no_show_ingressos_derivada | taxa_retirada_pedidos | ocupacao_sessao | receita_sessao_centavos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 11-12-2026-20h00 | 2026-12-11T23:00:00.000Z | 60 | 0 | 0 | 0 | 0 | 0 | 0 | n/a | n/a | n/a | 0,0% | 0 |
| 20-12-2026-19h30 | 2026-12-20T22:30:00.000Z | 62 | 1 | 1 | 0 | 0 | 1 | 1 | 100% | 100% | 0% | 1,6% | 4000 |
| 20-12-2026-20h00 | 2026-12-20T23:00:00.000Z | 5 | 0 | 0 | 0 | 0 | 0 | 0 | n/a | n/a | n/a | 0,0% | 0 |
| 21-12-2026-19h30 | 2026-12-21T22:30:00.000Z | 5 | 2 | 4 | 1 | 2 | 1 | 2 | 50% | 50% | 50% | 80,0% | 14000 |

Somas das 4 sessoes maduras (conferencia): pedidos pagos 3, ingressos pagos 5, retirados pagos 1 pedido/2 ingressos, no-show 2 pedidos/3 ingressos (derivado), receita 18000 centavos. Identidade pagos=retirados+no-show confere linha a linha. Taxas com denominador 0 = n/a (nunca 0%).

## Assinaturas
Financeiro (preencheu e reconciliou): ____ Data: ____
Dados (definicoes conferidas): ____ Data: ____
Banco da semana (real / sintetico-e2e ate source/is_test existir): ____
Divergencias abertas (item/dono/prazo): ____
