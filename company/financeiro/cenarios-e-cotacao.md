# Cenarios e minuta de cotacao - Financeiro (ciclo 2)

Atualizado: 2026-12-24 | Base: sessao de 60 lugares, preco 40/20, cota meia 40% | Sem custos reais ainda (ver bloqueio)

## 1. Cenarios por sessao (calculado pelo Financeiro)
cap60 occ30% mixMeia0%: vendidos=18 (int18+meia0) bruto=R$720 | MP Pix liquido=R$712.87 | MP cartao hora liquido=R$684.14 | Asaas Pix fixo liquido=R$681.30 (taxa R$38.70)
cap60 occ30% mixMeia20%: vendidos=18 (int14+meia4) bruto=R$640 | MP Pix liquido=R$633.66 | MP cartao hora liquido=R$608.13 | Asaas Pix fixo liquido=R$601.30 (taxa R$38.70)
cap60 occ30% mixMeia40%: vendidos=18 (int11+meia7) bruto=R$580 | MP Pix liquido=R$574.26 | MP cartao hora liquido=R$551.12 | Asaas Pix fixo liquido=R$541.30 (taxa R$38.70)
cap60 occ50% mixMeia0%: vendidos=30 (int30+meia0) bruto=R$1200 | MP Pix liquido=R$1188.12 | MP cartao hora liquido=R$1140.24 | Asaas Pix fixo liquido=R$1135.50 (taxa R$64.50)
cap60 occ50% mixMeia20%: vendidos=30 (int24+meia6) bruto=R$1080 | MP Pix liquido=R$1069.31 | MP cartao hora liquido=R$1026.22 | Asaas Pix fixo liquido=R$1015.50 (taxa R$64.50)
cap60 occ50% mixMeia40%: vendidos=30 (int18+meia12) bruto=R$960 | MP Pix liquido=R$950.50 | MP cartao hora liquido=R$912.19 | Asaas Pix fixo liquido=R$895.50 (taxa R$64.50)
cap60 occ80% mixMeia0%: vendidos=48 (int48+meia0) bruto=R$1920 | MP Pix liquido=R$1900.99 | MP cartao hora liquido=R$1824.38 | Asaas Pix fixo liquido=R$1816.80 (taxa R$103.20)
cap60 occ80% mixMeia20%: vendidos=48 (int38+meia10) bruto=R$1720 | MP Pix liquido=R$1702.97 | MP cartao hora liquido=R$1634.34 | Asaas Pix fixo liquido=R$1616.80 (taxa R$103.20)
cap60 occ80% mixMeia40%: vendidos=48 (int29+meia19) bruto=R$1540 | MP Pix liquido=R$1524.75 | MP cartao hora liquido=R$1463.31 | Asaas Pix fixo liquido=R$1436.80 (taxa R$103.20)
cap60 occ100% mixMeia0%: vendidos=60 (int60+meia0) bruto=R$2400 | MP Pix liquido=R$2376.24 | MP cartao hora liquido=R$2280.48 | Asaas Pix fixo liquido=R$2271.00 (taxa R$129.00)
cap60 occ100% mixMeia20%: vendidos=60 (int48+meia12) bruto=R$2160 | MP Pix liquido=R$2138.62 | MP cartao hora liquido=R$2052.43 | Asaas Pix fixo liquido=R$2031.00 (taxa R$129.00)
cap60 occ100% mixMeia40%: vendidos=60 (int36+meia24) bruto=R$1920 | MP Pix liquido=R$1900.99 | MP cartao hora liquido=R$1824.38 | Asaas Pix fixo liquido=R$1791.00 (taxa R$129.00)
Leitura:
- Ocupacao manda mais que o mix: lotar gastando a cota (100% occ, 40% meia, bruto R$ 1.920) rende mais que meia sala so de inteira (50% occ, 0% meia, R$ 1.200).
- O mix tira ate 20% quando a cota enche (media R$ 32 vs R$ 40), mas e o preco de cumprir a cota de 40%.
- Pix fixo (Asaas hoje) corroi sessao fraca: 30% occ paga R$ 38,70 de taxa fixa sobre R$ 516-720 brutos.
- Cartao na hora (MP 4,98%) custa ~5x o Pix MP na mesma sessao: empurrar Pix no checkout vale ~R$ 4 a cada R$ 100.

## 2. Liquidez (prazo de recebimento muda o caixa, nao o lucro)
- MP Pix na hora: dinheiro no dia da venda (permite pagar custo da semana).
- MP cartao na hora 4,98% / 14d 4,48% / 30d 2,95-3,99%: prazo e desconto explicito - escolher so com custo de capital na mao.
- Stripe cartao 30 dias corridos: a bilheteria de hoje vira recebivel de 1 mes; exige reserva de caixa.
- Sem custo de capital informado pelo fundador, Financeiro nao recomenda antecipacao paga.

## 3. Break-even (formula pronta, falta o custo)
Ingressos/semana no break-even = custos fixos da semana / (preco medio liquido por ingresso)
Preco medio liquido (exemplo, mix 20% meia): bruto medio R$ 36,00; menos MP Pix 0,99% = R$ 35,64; menos MP cartao hora 4,98% = R$ 34,21.
Exemplo ilustrativo NAO e custo real: se custos fixos fossem R$ 3.600/semana, break-even Pix MP ~= 101 ingressos/semana (101 x 35,64 ~= 3.600). Substituir pelo custo real do Pedro.
Variavel por ingresso (ex.: % do distribuidor/filme) entra subtraindo do denominador - pedir o percentual.

## 4. Minuta de cotacao ao fundador/provedor (perguntas obrigatorias)
1. Taxa Pix online e presencial (QR/maquininha), cartao credito/debito a vista, parcelado se houver; mensalidade, adesao, minima.
2. Prazo de recebimento padrao e custo de antecipacao por meio; Pix cai na hora mesmo para conta nova?
3. Taxa devolvida, retida ou parcial em: reembolso voluntario, estorno, chargeback? Valor da disputa/chargeback.
4. Janela de reembolso total/parcial por meio; saldo minimo exigido; prazo de retorno ao cliente.
5. Webhook: assinatura HMAC, eventos disponiveis (pago, reembolsado, chargeback), retentativas, consulta de pagamento na API.
6. LGPD: papel de operador, DPA, suboperadores, regiao de dados, retencao de logs, notificacao de incidente e prazo.
7. Presencial hoje e balcao: maquininha/QR tem a mesma conta e conciliacao do online? Uma liquidacao so?
8. Suporte, SLA, responsavel comercial e contato para chargeback (prazo de defesa em dias uteis).
Respostas voltam ao Financeiro para recalcular a cesta de R$ 3.200 antes da assinatura. Nada de credencial neste arquivo.

## 5. Decisoes pendentes do fundador (bloqueiam o proximo passo util)
- Provedor (curta lista MP/Stripe em gateways.md); prazo-limite de reembolso (sugestao tecnica: ate 2h antes da sessao, alinhado ao teto P0-2 do BOARD).
- Planilha de custos + percentual de distribuicao; preco unico 40/20 ou por sessao apos baseline de 4 semanas.
