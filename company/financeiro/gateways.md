# Comparativo de gateways - recomendacao ao fundador (sem integracao)

Atualizado: 2026-12-24 | Dono: Financeiro | Decisao: Pedro (fundador) | Integracao: proibida sem ordem CEO+Pedro
Taxas: tabelas publicas conferidas em dezembro/2026 via busca web (paginas oficiais e docs citados). Confirmar proposta comercial antes de contratar; taxa de campanha nao e taxa normal.

## Estado atual
payment_method = counter (balcao, 0001:20). Pagamento e baixa manual do operador (mark-paid, booking.ts:949), sem gateway, sem webhook, sem estorno no sistema (sem refunded, Dados R8). Custo financeiro hoje: R$ 0 de taxa, mas caixa manual sem autor registrado (Dados R13) e sem reconciliacao automatica.

## Comparativo (online, venda avulsa de ingresso)
| Provedor | Pix | Cartao credito a vista | Recebimento | Mensalidade | Webhook | Estorno (janela doc.) |
|---|---|---|---|---|---|---|
| Mercado Pago | 0,99% na hora | 4,98% na hora / 4,48% 14d / 2,95%-3,99% 30d (Checkout vs link diferem) | Pix na hora; cartao ano prazo escolhido | zero no checkout | sim, x-signature HMAC; consultar pagamento na API antes de liberar | total/parcial ate 180 dias da aprovacao, exige saldo; Pix volta a conta do pagador |
| Stripe BR | 1,19% (fonte secundaria diz somente por convite - VERIFICAR) | 3,99% + R$ 0,39 nacional (+2% internacional) | cartao 30 dias corridos; Pix ate 2 dias uteis | sem no padrao | eventos assinados (padrao Stripe) | Pix total/parcial ate 90 dias, em minutos (sem prazo maximo garantido); disputa R$ 55 |
| PagBank (PagSeguro) | 1,89% checkout | 4,99%+R$0,40 14d / 3,99%+R$0,40 30d | 14/30 dias | nao consta na pagina | API de cancelamento de pedido | cartao ate 350 dias (debito Mastercard 180); boleto 90 dias |
| Asaas | fixo por transacao (~R$ 1,59-2,15 conforme visita - VERIFICAR) | 2,99% + R$ 0,49 | cartao 32 dias (ou 2d uteis com antecipacao) | sem | eventos PAYMENT_REFUNDED/PARTIALLY_REFUNDED/CHARGEBACK_REQUESTED etc. | total/parcial Pix e cartao; cartao pode levar ate 10 dias uteis na fatura |
| Pagar.me | 0,99% | 4,19% (pagina diz valor de campanha Black Friday) | anunciado D+1 com asterisco nao explicado | nao consta | charge.paid / charge.refunded / chargeback.received | documentado via API de estorno; chargeback como status de cobranca |

Presencial (balcao/maquininha): hoje e counter manual. Maquininha/Point e QR presencial tem tabela propria, diferente do checkout online - nao usar taxa online para presencial. Confirmar na proposta.

## Impacto no ingresso (calculado pelo Financeiro, 24/12/2026)
| Medio | Inteira R$ 40 | Meia R$ 20 |
|---|---|---|
| MP Pix 0,99% | R$ 0,40 | R$ 0,20 |
| Stripe Pix 1,19% | R$ 0,48 | R$ 0,24 |
| PagBank Pix 1,89% | R$ 0,76 | R$ 0,38 |
| MP cartao na hora 4,98% | R$ 1,99 | R$ 1,00 |
| Stripe cartao 3,99%+0,39 | R$ 1,99 | R$ 1,19 |
| PagBank cartao 14d 4,99%+0,40 | R$ 2,40 | R$ 1,40 |
| Asaas cartao 2,99%+0,49 | R$ 1,69 | R$ 1,09 |
| Asaas Pix fixo R$ 2,15 | R$ 2,15 (5,38%) | R$ 2,15 (10,75%) |
| AbacatePay Pix fixo R$ 0,80 (referencia) | R$ 0,80 (2,00%) | R$ 0,80 (4,00%) |
Cesta 100 ingressos (60x40 + 40x20 = R$ 3.200): tudo Pix no MP = R$ 31,68; tudo cartao MP na hora = R$ 159,36; tudo cartao Asaas = ~R$ 144,68; tudo Pix Asaas fixo = R$ 215,00.
Licao: taxa fixa penaliza a meia; taxa percentual penaliza proporcional. Para ticket de R$ 20-40, Pix percentual < Pix fixo.

## Webhook, estorno e LGPD (criterios de aceite, quem integra e o Backend/Seguranca)
- Webhook: endpoint publico assinado no provedor, validacao de assinatura no servidor, NUNCA liberar ingresso so pelo corpo do webhook - reconsultar pagamento na API (regra documentada do MP; aplicar a todos). Segredo so em variavel de ambiente, nunca em arquivo/relatorio (CHARTER regra 6).
- Idempotencia: reaproveitar a chave de idempotencia ja existente nos pedidos (UNIQUE screening+idempotency_key, 0001) e gravar id do pagamento do gateway no pedido - desenho e do Backend/CTO.
- Estorno: janela e saldo variam (MP 180d, Stripe Pix 90d, PagBank ate 350d). Confirmar se a taxa do gateway e devolvida no estorno/chargeback - muda a politica de reembolso.
- Chargeback: so existe no cartao. Stripe cobra R$ 55/disputa na fonte secundaria; demais nao publicaram o valor na busca. Pedir na proposta. Prazo de defesa e curto - quem monitora e dono do fechamento semanal.
- LGPD: gateway vira operador de dados de pagamento; Meqe Cine segue controlador. Minimizar: nao armazenar numero/CVV de cartao, guardar so id/status/valor do gateway. Documento de meia NUNCA vai para o gateway. Exigir DPA/termos, regiao de armazenamento e plano de incidente do provedor (Seguranca valida).
- Liquidez: Pix na hora (MP) financia a operacao; cartao 30d (Stripe) exige caixa para 1 mes. Escolher prazo e escolher capital de giro.

## Recomendacao do Financeiro (nao e decisao)
1. Curta lista para o Pedro: Mercado Pago (melhor Pix % + recebimento na hora) e Stripe (melhor doc/API, porem cartao D+30 e Pix possivelmente por convite).
2. Asaas so entra se o Pix fixo for negociado para baixo (hoje inviavel na meia). PagBank/Pagar.me so com proposta que bata 0,99% Pix e cartao <= 4,48%.
3. Proximo passo e do fundador: autorizar (ou nao) cotacao formal com CNPJ/endereco fiscal - so entao Backend desenha integracao e Seguranca valida LGPD. Financeiro nao toca credencial nem integra.
