# Variacoes de preco como cenario para o Pedro - SEM alterar o vigente

Status: CENARIO para decisao do fundador Pedro (24/12/2026) | Preco vigente MANTIDO: inteira R$ 40 / meia R$ 20 ate ordem dele
Base: precificacao.md (CHECK 2000/4000 na 0001; cota meia FLOOR 40%; booking.ts:11-12) + cenarios-e-cotacao.md | Sem custos/baseline reais: isto e sensibilidade, nao otimizacao

## Premissas explicitas do modelo (leia antes dos numeros)
P1 Sessao de referencia: 60 lugares (default da 0001); meia = 50% da inteira em todos os cenarios; cota de meia FLOOR(40%)=24 maximo (cap. 60).
P2 Corte A (comparavel): 50% de ocupacao (30 vendidos) com mix 20% de meia (24 inteiras + 6 meias). Corte B (teto): 100% ocupada com mix 40% (36+24) - pior receita por assento vendido.
P3 Tabela 1 assume demanda e mix INALTERADOS pela mudanca de preco (receita varia na mesma % do preco); a reacao da demanda e modelada a parte na secao 2 (elasticidade/ponto de empate), nao embutida na tabela.
P4 "Liquido" = bruto menos taxa Pix Mercado Pago 0,99% (site oficial, dez/2026); demais colunas sao BRUTAS (sem cartao, impostos, % distribuidor ou custos - nao informados pelo fundador).
P5 Sem promocoes, sem preco por sessao/dia no vigente, sem mudanca de grade/horario/conversao/no-show nos cenarios; ocupacao e hipotetica (nao ha baseline real - so banco QA sintetico).
P6 Qualquer cenario diferente de 40/20 e hipotetico: exige migration do CHECK + constantes/literais (secao 3) e ordem do Pedro; nada foi alterado.

## 1. Cenarios por sessao (cap. 60; cortes A e B da premissa P2)

| Cenario | Inteira / Meia | A: 50% occ, mix 20% meia (24F+6M=30 sold) bruto | liquido Pix MP 0,99% | B: 100% occ, mix 40% (cota cheia) bruto |
|---|---:|---:|---:|---:|
| Manter (vigente) | R$ 40,00 / R$ 20,00 | R$ 1080,00 (+0.0%) | R$ 1069,31 | R$ 1920,00 |
| -10% promocional | R$ 36,00 / R$ 18,00 | R$ 972,00 (-10.0%) | R$ 962,38 | R$ 1728,00 |
| Semana -12,5% | R$ 35,00 / R$ 17,50 | R$ 945,00 (-12.5%) | R$ 935,64 | R$ 1680,00 |
| +10% | R$ 44,00 / R$ 22,00 | R$ 1188,00 (+10.0%) | R$ 1176,24 | R$ 2112,00 |
| +20% | R$ 48,00 / R$ 24,00 | R$ 1296,00 (+20.0%) | R$ 1283,17 | R$ 2304,00 |
| Premium +25% | R$ 50,00 / R$ 25,00 | R$ 1350,00 (+25.0%) | R$ 1336,63 | R$ 2400,00 |
Leitura: variacao de preco muda a receita na MESMA proporcao se demanda e mix nao mudarem (ex.: +20% = +20% bruto nos dois cortes). O risco nao e a aritmetica - e a demanda (secao 2) e o custo de mudanca (secao 3).

## 2. Elasticidade: quanto de demanda o preco aguenta (ou precisa)
preco +10%: tolera queda de demanda ate 9.1% mantendo receita; preco +20%: tolera queda de demanda ate 16.7% mantendo receita; preco +25%: tolera queda de demanda ate 20.0% mantendo receita; preco -10%: precisa de +11.1% de demanda para empatar receita.
Tabela de receita indice (base 100 no preco atual): preco +10% com demanda -5% = 104,5; -10% demanda = 99,0; -15% = 93,5. Preco +20% com demanda -10% = 108,0; -16,7% = 100,0; -20% = 96,0. Preco -10% com demanda +5% = 94,5 (perde); +11,1% = 100,0; +20% = 108,0.
Break-even em ingressos: com preco +20% e mesma demanda, ingressos necessarios caem 16,7% ((custos fixos)/(preco medio liquido) - ver cenarios-e-cotacao.md secao 3, ainda sem custos reais).
Sem elasticidade medida (sem baseline real de 4 semanas) qualquer variacao e aposta: o numero acima diz o ponto de empate, nao a resposta do publico de Tupa.

## 3. O que cada variacao EXIGE para existir (custo de mudanca - nao feito)
Todo preco novo quebra o estado atual: CHECK price_cents IN (2000,4000) em cinema_seats e cinema_order_items (0001:40,59), constantes 4000/2000 (booking.ts:11-12) e literais em CheckoutForm/TicketChooser/textos. Variacao exige migration + codigo + textos juntos (Backend/Frontend via CEO).
- Simples (vale para todas as sessoes): trocar o par unico - menor esforco, perde diagnostico por sessao.
- Por sessao/dia (estreia premium, fds x semana): exige preco por sessao (tabela/config) - e a arquitetura que o Financeiro ja propoe em precificacao.md F1/F2; bom para testar sem contaminar a semana inteira.
- Promocao/cupom: nao existe mecanismo hoje; nao simular desconto sem desenho do Backend/Produto.

## 4. Recomendacao ao Pedro (decisao dele, sem ordem nao muda nada)
1. MANTER 40/20 ate completar 4 semanas de operacao real (baseline do Dados; hoje so ha banco QA sintetico - fechamento-001 rotulado sintetico_qa).
2. Se quiser testar apos baseline, testar UM cenario por vez, numa sessao/dia delimitado (ex.: premium +25% so em estreia/fim de semana OU semana promocional -10%), medindo ocupacao, mix de meia, conversao pre-reserva->pago e no-show contra a baseline.
3. Nunca variar preco junto com outra mudanca grande (filme, horario, gateway) - sem isso nao da para atribuir efeito.
4. Meia sempre a 50% da inteira nos cenarios (regra visivel ao cliente em app/meia-entrada); cota 40% intacta em todos (cap. 60 = 24 meias; preco medio por ingresso entre 80% e 100% da inteira conforme o mix).

## 5. Pendente do fundador
(1) Manter 40/20 ou autorizar desenho de preco por sessao para teste futuro; (2) custo fixo/variavel + % distribuidor para transformar cenario em lucro; (3) provedor MP/Stripe (minuta no inbox do CEO) - preco liquido por ingresso muda com a taxa escolhida.
