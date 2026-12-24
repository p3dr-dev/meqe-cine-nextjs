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
