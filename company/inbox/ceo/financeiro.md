# Financeiro -> CEO - Meqe Cine Digital

## 2026-12-24 - Ciclo 1 (decisoes e pedidos)
F-01 Preco atual confirmado: inteira R$ 40 / meia R$ 20, cota de meia FLOOR(40% da capacidade), CHECK price_cents IN (2000,4000) em cinema_seats e cinema_order_items (0001:40,59). Detalhes e riscos em company/financeiro/precificacao.md.
F-02 Risco financeiro principal: preco hardcoded em 4+ lugares (booking.ts, CheckoutForm, TicketChooser, textos) + banco sem CHECK tipo<->preco nem total=soma dos itens. Pecos ao CTO/Backend via CEO: preco como dado, CHECKs, cota unica (hoje JS + 2 SQLs).
F-03 Gateway (decisao do Pedro): recomendacao Financeiro = Mercado Pago (Pix 0,99% na hora) ou Stripe (API/doc; cartao 30d; Pix verificar convite). Asaas Pix fixo inviavel na meia (10,75%) salvo negociacao. Comparativo com webhook/estorno/LGPD/liquidez em company/financeiro/gateways.md. Nao integrei nada; aguardo ordem CEO+Pedro para cotacao formal.
F-04 Fechamento semanal proposto: seg 10h SP, semana seg-dom; receita por paid_at, ingressos por itens, retirados/no-show conforme Dados, reconciliacao total x itens e caixa x sistema com tolerancia zero. Ritual completo em company/financeiro/fechamento-semanal.md.
F-05 Politica de reembolso = proposta (nao vigente): integral em cancelamento do cinema, prazo-limite a definir pelo fundador, parcial por assento, sem reembolso em no-show; hoje o sistema nem representa estorno (sem refunded).
F-06 Bloqueio/custo: nao ha planilha de custos nem baseline na empresa (instalacao vazia). Pecos ao CEO/Pedro: custos fixos/variaveis para calcular break-even; manter 40/20 ate 4 semanas de operacao real.
F-07 Meia sem prova persistida (verifiedHalfSeats em memoria, Dados R5): fechamento depende de log manual da bilheteria ate o Backend gravar a conferencia.

## 2026-12-24 - Ciclo 2
F-08 Cenarios: ocupacao pesa mais que o mix de meia; tabela completa em company/financeiro/cenarios-e-cotacao.md (sessao 60 lugares).
F-09 Liquidez: priorizar Pix na hora; cartao 30d (Stripe) so com reserva de caixa. Nao recomendo antecipacao paga sem custo de capital do fundador.
F-10 Minuta de cotacao pronta com 8 blocos obrigatorios (taxa devolvida em estorno, valor de chargeback, DPA/LGPD, presencial+online conciliados). Pecos ao CEO: disparar cotacao MP/Stripe apos o Pedro autorizar, e enviar custos + % distribuidor para o break-even.
F-11 Sugestao de prazo de reembolso: ate 2h antes da sessao (alinhado ao teto P0-2 do BOARD) - decisao do fundador.

F-12 Tick 16:53 reverificado pos-restart: os dois arquivos do ciclo 1 ja existiam (ciclos 1-2 desta sessao); conteudo conferido sem duplicar - precificacao, gateways (recomendacao MP/Stripe ao Pedro) e ritual alinhado ao Dados completos.

## 2026-12-24 - Fechamento ciclo 1 + ciclo 2
F-13 Ciclo 1 fechado: company/financeiro/ completo (precificacao, gateways com fontes, ritual/reembolso) + reports/inbox existem. Provedor continua decisao do Pedro; recomendacao MP (Pix 0,99% na hora) ou Stripe (API, cartao D+30) em gateways.md.
F-14 Ciclo 2: template semanal em company/financeiro/fechamento-template.md/.csv, alinhado ao METRICS/Dados 24/12 16:54. Receita(paid_at) x vendidos(itens) x retirados(pedidos e ingressos) x no-show(>2h), com divergencia pre-P0-3 explicita (-375 no benchmark QA). Pecos ao Dados via CEO: validar colunas, em especial no_show_ingressos_derivado.


## 2026-12-24 - MINUTA DE COTACAO AO FUNDADOR PEDRO (via CEO) - decisao pendente
Para: Pedro, fundador | Via: CEO (company/inbox/ceo/financeiro.md) | De: Head Financeiro | Assunto: provedor de pagamento para vender ingresso online (e balcao)
Pedro,
1. OBJETO E DECISAO PEDIDA: autorizar cotacao formal (CNPJ/endereco fiscal) de provedor de pagamento e escolher entre Mercado Pago e Stripe (curta lista abaixo). Sem essa autorizacao nao ha integracao, credencial ou mudanca de preco. Hoje vendemos so no balcao (counter, baixa manual), sem taxa e sem estorno no sistema.
2. RECOMENDACAO FINANCEIRA (fundamentada, nao e decisao): (a) Mercado Pago - Pix 0,99% na hora, cartao 4,98% na hora a 2,95-3,99%/30d, reembolso total/parcial ate 180 dias (docs oficiais, dez/2026); (b) Stripe - API/webhook mais maduros, Pix 1,19% (verificar disponibilidade por convite) e cartao 3,99%+R$0,39 com recebimento em 30 dias. Asaas/PagBank/Pagar.me ficam fora da curta lista pelos motivos em company/financeiro/gateways.md (Pix fixo = 10,75% na meia-reais no Asaas; Pix 1,89% no PagBank).
3. IMPACTO NO BOLSO (calculado): ingresso R$40/R$20 - Pix MP custa R$0,40/R$0,20; cartao MP na hora R$1,99/R$1,00. Cesta de 100 ingressos (R$3.200): tudo Pix MP = R$31,68 de taxa; tudo cartao MP na hora = R$159,36. Empurrar Pix no checkout vale ~R$4 a cada R$100.
4. PERGUNTAS OBRIGATORIAS NA COTACAO: taxas online E presenciais (maquininha/QR tem tabela propria); prazo de recebimento e custo de antecipacao; taxa devolvida ou retida em reembolso/chargeback e valor da disputa; janela de reembolso total/parcial por meio; webhook assinado e eventos (pago/reembolsado/chargeback); LGPD/DPA e suboperadores; conciliacao unica online+balcao; SLA de suporte e prazo de defesa de chargeback.
5. DUAS DECISOES JUNTO: (i) prazo-limite de reembolso sugerido ate 2h antes da sessao (alinhado ao teto P0-2 do BOARD) - proposta em fechamento-semanal.md; (ii) enviar custos fixos/variaveis e % do distribuidor para calcular break-even (hoje inexistentes; preco 40/20 mantido ate baseline de 4 semanas).
6. DEPOIS DA SUA ORDEM (ainda via CEO): Seguranca valida LGPD/webhook, Backend desenha integracao e fechamento automatizado (spec em company/financeiro/spec-automacao-fechamento.md), Financeiro reconcilia liquidacao x pedidos toda semana. Nenhuma credencial em arquivo ou chat.
Aguardo a decisao. - Financeiro


## 2026-12-24 - Fechamento 001 preenchido (tick CEO)
F-15 Primeira instancia fechada em company/financeiro/fechamento-001-2026-12-12-13dias.md (+ linha em fechamentos-preenchidos.csv): receita 2716000 centavos, 431 pedidos pagos, 861 ingressos pagos, 375 pedidos retirados, 750 ingressos retirados (api=750), divergencia 0 carimbada pelo Dados 24/12 16:54. Declaracao: banco QA sintetico e janela de 13 dias (Q-CANON-1), nao semana seg-dom nem baseline de producao; meias/no-show/ocupacao/caixa nao apurados (vazio honesto).
F-16 Minuta ao Pedro: ja formalizada acima neste arquivo (secao MINUTA DE COTACAO AO FUNDADOR PEDRO) - MP Pix 0,99% na hora vs Stripe API/cartao D+30, decisao pendente do Pedro, sem duplicar;
F-17 Spec de automacao: ja entregue em company/financeiro/spec-automacao-fechamento.md (aguardando sua ordem ao Backend);


## 2026-12-24 - Confirmacoes do tick + cenario de preco ao Pedro
F-18 Fechamento semanal REAL (ritual): primeira instancia em company/financeiro/fechamento-001-2026-12-12-13dias.md - 431 pedidos/861 ingressos pagos, 375/750 retirados, R$ 27.160,00/13d, divergencia 0 (carimbo Dados 24/12 16:54). Marcacao honesta: banco_real_ou_sintetico=sintetico_qa (banco local QA do Dados, janela Q-CANON-1 de 13 dias) ate existir fonte real separada; nao e baseline de producao.
F-19 Minuta MP/Stripe ao Pedro CONFIRMADA no registro: secao MINUTA DE COTACAO AO FUNDADOR PEDRO na linha 25 deste arquivo (MP Pix 0,99% na hora vs Stripe API/cartao 30d; decisao pendente do Pedro). Novo cenario de variacao de preco para ele em company/financeiro/variacoes-preco-cenario.md - preco vigente 40/20 NAO alterado, sem ordem dele.


## 2026-12-24 - CENARIOS (tick CEO) confirmados
F-20 Publicado em company/financeiro/variacoes-preco-cenario.md: atual 40/20 vs -10%, -12,5% semana, +10%, +20%, premium +25%, com impacto projetado por sessao e PREMISSAS EXPLICITAS do modelo (P1-P6: cap.60, meia 50%, cota 40%, cortes 50% occ/mix20% e 100%/mix40%, demanda inalterada na tabela + elasticidade separada, liquido so Pix MP 0,99%). Nenhuma mudanca de preco vigente sem ordem do Pedro. Semana do template ja fechada (fechamento-001, sintetico_qa); proximo ritual so com dados novos.

F-21 Template amarrado pos-B3: fechamento-template.md mapeia cada campo ao AdminSummary (checkedInOrders/checkedInTickets incluidos, booking.ts:330-341) e a serie diaria; fechamento seg 10h soma 7d seg-dom (periodo=week e semana corrente aberta). Minuta MP/Stripe MANTIDA aguardando Pedro na linha 25 deste arquivo - sem reenvio.

F-22 Template pos-B3 carimbado: fechamento-001 ganhou bloco AdminSummary (paidOrders 431, paidTickets 861, checkedInOrders 375, checkedInTickets 750, revenueCents 2716000; divergencia 0 do Dados) como exemplo de referencia direto do painel. Template ja estava amarrado aos 4 campos (conferido).
F-23 Proxima alavanca especificada: company/financeiro/no-show-por-sessao.md (taxa por sessao madura >2h a partir do check-in por pedido; identidade pagos=retirados+no-show; agregado so de sessoes maduras; no-show por ingresso derivado pendente do Dados). Extracao por sessao depende de Backend/Dados sob sua ordem - sem numeros inventados.

F-24 TEMPLATE FINAL carimbado: exemplo pos-B3 com nomes finais da API em fechamento-001 (paidOrders 431, paidTickets 861, checkedInOrders 375, checkedInTickets 750, revenueCents 2716000; divergencia 0 do Dados, base QA sintetico_qa rotulada). Anexo no-show por sessao aberto DENTRO de fechamento-template.md (1 linha/sessao madura >2h, derivado do check-in por pedido, identidade pagos=retirados+no-show): celulas nao apuradas ate extracao por screening_id - sem dado fabricado alem do snapshot reconciliado.

F-25 NO-SHOWER (tick CEO) fechada no template: anexo de fechamento-template.md agora define por sessao madura (>2h, Dados) pedidos pagos x retirados x no-show (canonico) E ingressos pagos x retirados x no-show derivado (itens do check-in por pedido, com taxa derivada rotulada). Snapshot carimbado referenciado (431/375 pedidos, 861/750 ingressos, QA sintetico 13d) como total reconciliado - nao preenche sessao. Anexo segue NAO APURADO ate extracao por screening_id (Backend/Dados sob ordem do CEO); variacoes de preco seguem ao Pedro sem tocar o vigente.

F-26 NO-SHOW por sessao: verificado pos-restart - extracao despachada (BOARD 20:03Z) ainda NAO entregue (METRICS sem numeros por sessao; codigo 0 hits noShow; Dados/Backend sem entrega rotulada). Anexo do template segue NAO APURADO, nenhuma taxa fabricada dos totais. Preencho assim que os numeros rotulados chegarem.

F-27 NO-SHOW por sessao PREENCHIDO: Backend entregou a extracao (booking.ts:418-464 + attendance.ts + teste); executei somente-leitura sobre copia do snapshot .local-db (QA sintetico) em 2026-12-24T22:09:52Z. Maduras: 4 de 395 sessoes - 11-12-2026-20h00 (0), 20-12-2026-19h30 (1 pago, 1 no-show, taxa100%, ocup1,6%), 20-12-2026-20h00 (0), 21-12-2026-19h30 (2 pagos/4 ing., 1 retirado, 1 no-show, taxa50%, ocup80%). Somas maduras 3/5, 1/2, 2/3, R$180,00 - nao comparavel aos 431/861 de calendario (base futura). Anexo em fechamento-template.md + fechamento-001.

F-28 RITUAL fechado: fechamento-001 encerrado (calendario pos-B3 431/861, 375/750, R$27.160,00 divergencia 0 + serie por sessao madura 4 sessoes somas 3/5-1/2-2/3 identidade ok; ensaio QA sintetico, nao baseline). Proxima janela registrada: 2026-12-28 a 2027-01-03 seg-dom SP, ritual seg 2027-01-04 10h SP (serie diaria + extracao por sessao + reconciliacao). Variacoes de preco seguem ao Pedro; vigente 40/20 intocado.
