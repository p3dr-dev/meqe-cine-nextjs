# Template de fechamento semanal - Financeiro x Dados (ciclo 2)

Status: PRONTO PARA USO pos-P0-3 (24/12/2026) - Dados reconciliou API/SQL divergencia zero em 24/12 16:54 (METRICS secao 11.7); cards da UI ainda pendentes do Frontend (divergencia de tela so apos entrega, nao trava o fechamento SQL/CSV)
Fonte normativa: company/data/METRICS.md (secoes 2, 3 e 11/Q-CANON) | Ritual: fechamento-semanal.md | Pauta da reuniao semanal: company/data/WEEKLY-REVIEW.md (este template e a folha numerica que alimenta a pauta de 1 pagina do Dados)
Arquivo irmao: fechamento-template.csv (mesmas colunas, uma linha por semana, dinheiro sempre em centavos)

## Como usar (15 min, toda segunda 10h SP)
1. Copie a linha do CSV para a semana seg-dom anterior (America/Sao_Paulo). Nunca edite o header.
2. Preencha das fontes da tabela abaixo. Relatorio do painel/CSV so entra na coluna *_relatorio_api - nunca substitui o canonico.
3. Calcule divergencias. Qualquer divergencia != 0 = fechamento NAO assinado: abrir item no inbox do CEO. (A divergencia -375 pre-P0-3 e historica; pos-entrega a meta e zero - ver validacao abaixo.)
   Declaracao obrigatoria ate existir source/is_test (proposta do Dados pendente de aprovacao do CEO): escreva nas assinaturas se o banco da semana e real ou sintetico/e2e.
4. Financeiro assina; Dados confere definicoes e carimba "confere"; divergencia ou decisao vai para company/inbox/ceo/financeiro.md.

## Campos (definicao canonica do Dados)
| Campo | Definicao | Fonte |
|---|---|---|
| receita_realizada_centavos | SUM(total_cents) status=paid, por paid_at na semana (caixa) | cinema_orders; getAdminSummary/getDailyReport |
| pedidos_pagos | COUNT pedidos paid (mesmo filtro) | cinema_orders |
| ingressos_pagos | COUNT itens de pedidos paid | cinema_order_items (paidTickets entregue no P0-3: booking.ts:260,294,324,378; CSV canonico de 6 colunas) |
| meias_pagas / mix_meia | COUNT itens half / ingressos_pagos | itens paid |
| preco_medio_ingresso_centavos | receita / ingressos_pagos | derivada |
| ticket_medio_pedido_centavos | receita / pedidos_pagos | derivada |
| assentos_por_pedido | ingressos_pagos / pedidos_pagos | derivada |
| pedidos_retirados | COUNT orders com checked_in_at na semana | cinema_orders, campo separado de ingressos_retirados desde o P0-3 |
| ingressos_retirados (canonico) | COUNT itens dos pedidos retirados | SQL Q-CANON do Dados (METRICS secao 11) |
| ingressos_retirados_relatorio_api | valor que o relatorio/CSV chama de ingressos_retirados | API/CSV - so para divergencia |
| no_show_pedidos | paid, sessao iniciada ha >2h, checked_in_at nulo | cinema_orders (definicao atual do Dados, por pedido) |
| no_show_ingressos_derivado | itens dos pedidos no-show (PROPOSTA de derivacao - Dados valida) | itens dos pedidos acima |
| ocupacao_agregada | SUM(vendidos)/SUM(capacidade) das sessoes da janela | cinema_seats + cinema_screenings |
| estornos/chargebacks/receita_liquida | hoje: sistema nao representa estorno (sem refunded); pos-gateway: relatorio do provedor | balcao manual hoje; gateway depois |
| caixa_balcao_conferido / divergencia_caixa | dinheiro+Pix do balcao contados x receita do sistema | contagem fisica seg 10h |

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

## Assinaturas
Financeiro (preencheu e reconciliou): ____ Data: ____
Dados (definicoes conferidas): ____ Data: ____
Banco da semana (real / sintetico-e2e ate source/is_test existir): ____
Divergencias abertas (item/dono/prazo): ____
