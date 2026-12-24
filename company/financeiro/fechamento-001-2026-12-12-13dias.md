# Fechamento 001 - janela 12/12 a 24/12/2026 (13 dias) - PRIMEIRA INSTANCIA DO RITUAL

Status: FECHADO com divergencia zero (carimbo Dados) | Preenchido por Financeiro em 24/12/2026
Fonte dos numeros: reconciliacao Dados 24/12/2026 16:54 (company/reports/dados.md + METRICS secoes 11/11.7): SQL x API diffs=0 celula a celula em 13 dias
Banco/janela (declaracao obrigatoria): banco LOCAL DE QA/SINTETICO do Dados (nao e producao) e janela completa de 13 dias via Q-CANON-1 ($1=2026-12-12T00:00-03:00, $2=13) - NAO e uma semana seg-dom ISO; esta instancia e o ensaio/first closing do ritual e NAO vira baseline (regra do WEEKLY-REVIEW do Dados: semana sintetica e ensaio, nunca baseline). O template .csv limpo foi preservado; esta e a copia preenchida nº 001 (linha tambem em fechamentos-preenchidos.csv).
CEO tick: numeros solicitados 431/861, 375/750, R$ 27.160,00 em 13 dias - conferem com a fonte do Dados acima.

## Numeros fechados (centavos onde aplicavel)
| Campo | Valor | Origem |
|---|---:|---|
| receita_realizada_centavos | 2716000 (R$ 27.160,00) | SUM(total_cents) paid por paid_at |
| pedidos_pagos | 431 | COUNT orders paid |
| ingressos_pagos (vendidos) | 861 | COUNT itens paid (paidTickets) |
| pedidos_retirados | 375 | COUNT orders checked_in_at na janela |
| ingressos_retirados_canonico | 750 | COUNT itens dos retirados |
| ingressos_retirados_relatorio_api | 750 | relatorio pos-P0-3 |
| divergencia_ingressos_retirados | 0 | api - canonico |
| preco_medio_ingresso_centavos | 3154.47 -> R$ 31.54 (arredond. exibicao) | receita/ingressos |
| ticket_medio_pedido_centavos | 6301.62 -> R$ 63.02 | receita/pedidos |
| assentos_por_pedido | 1.9977 | ingressos/pedidos |

## Nao apurado nesta instancia (vazio honesto - nao inventar)
- meias_pagas/inteiras/mix_meia: a reconciliacao P0-3 do CEO/Dados nao trouxe a contagem. Derivacao ALGEBRICA (se precos sao so 4000/2000 pelo CHECK): implicaria 364 meias e 497 inteiras (mix 42.28%) - registrar como derivado, NAO como contado; contagem direta sai na proxima extracao.
- no_show_pedidos / no_show por ingresso: nao derivar de 431-375 (paid_at e checked_in_at sao relogios diferentes; no-show e por sessao iniciada ha >2h). Fica para a extracao por sessao (spec de automacao AC-F03).
- ocupacao_agregada: nao apurada (exige SUM vendidos/SUM capacidade das sessoes da janela).
- estornos/chargebacks/receita_liquida: sistema nao representa estorno (sem refunded) - tratar como nao_representado, nao como zero garantido.
- caixa_balcao: nao aplicavel (banco sintetico, sem contagem fisica).

## Reconciliacao e carimbo
- Dados (24/12/2026 16:54): serie 13 dias x 6 colunas canonicas, diffs=0 celula a celula; resumo all 431/861/R$ 27.160,00 EQUAL=true. Divergencia zero CARIMBADA pelo Dados nos campos pedidos x ingressos pagos/retirados e receita.
- Portoes nao exercitados nesta instancia: Q-CANON-4/integridade 7.1 constam zerados no ciclo 1 do Dados (0/0/0 mesma base); UI do painel segue pendente do Frontend.
Financeiro (fechamento 001 preenchido): 2026-12-24
Dados (carimbo divergencia zero): relatorio 24/12/2026 16:54
banco_real_ou_sintetico: sintetico_qa

## Exemplo carimbado pos-B3 (campos finais do resumo AdminSummary)
Valores do resumo (periodo all na base QA desta janela de 13 dias) - mesmos numeros do fechamento, agora com os nomes finais da API (booking.ts:330-341,388-392):
| Campo AdminSummary | Valor | Leitura no template |
|---|---:|---|
| paidOrders | 431 | pedidos_pagos |
| paidTickets | 861 | ingressos_pagos |
| checkedInOrders | 375 | pedidos_retirados |
| checkedInTickets | 750 | ingressos_retirados (canonico=API pos-B3) |
| revenueCents | 2716000 | receita_realizada_centavos |
Divergencia zero carimbada pelo Dados (24/12 16:54, diffs=0 celula a celula). Uso: este bloco e o EXEMPLO DE REFERENCIA para preencher o template direto do painel - proximas semanas reais copiam os 5 campos do resumo/serie diaria (7d seg-dom somados) sem SQL manual. Banco segue sintetico_qa (base QA do Dados); nao e semana seg-dom nem baseline.

## Anexo no-show preenchido pos-extracao (24/12/2026)
Extracao somente-leitura (copia do .local-db QA sintetico) via getMatureScreeningAttendance do Backend (booking.ts:418-464) em 2026-12-24T22:09:52Z: 4 sessoes maduras de 395 cadastradas (demais futuras). Arquivo completo do anexo: fechamento-template.md secao Anexo no-show por sessao.
| screening_id | cap. | pedidos pagos | ingressos pagos | retirados (paid) | no-show pedidos | no-show ingressos (deriv.) | taxa no-show ped. | ocupacao |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 11-12-2026-20h00 | 60 | 0 | 0 | 0/0 | 0 | 0 | n/a | 0,0% |
| 20-12-2026-19h30 | 62 | 1 | 1 | 0/0 | 1 | 1 | 100% | 1,6% |
| 20-12-2026-20h00 | 5 | 0 | 0 | 0/0 | 0 | 0 | n/a | 0,0% |
| 21-12-2026-19h30 | 5 | 2 | 4 | 1/2 | 1 | 2 | 50% | 80,0% |
Somas maduras: 3 pedidos / 5 ingressos pagos, 1/2 retirados pagos, 2/3 no-show, receita 18000 centavos. NAO comparavel aos totais-calendario 431/861 e 375/750 (coortes/relogios distintos; base majoritariamente futura). Identidade por sessao confere.

## Fechamento desta semana carimbada + proxima janela do ritual
Status: FECHAMENTO-001 ENCERRADO (ensaio do ritual sobre base QA sintetica).
- Totais-calendario pos-B3 carimbados (acima, secao Exemplo carimbado): paidOrders 431, paidTickets 861, checkedInOrders 375, checkedInTickets 750, revenueCents 2716000 - divergencia 0 do Dados (janela 13 dias 12/12-24/12/2026, banco sintetico_qa; nao e semana ISO nem baseline).
- Serie por sessao (anexo acima): 4 sessoes maduras extraidas (de 395 cadastradas) - somas maduras 3 pedidos/5 ingressos pagos, 1/2 retirados pagos, 2/3 no-show (derivado), receita 18000 centavos; identidade pagos=retirados+no-show conferida por sessao. Totais maduros NAO comparaveis aos de calendario (coortes/relogios distintos).
- Proxima janela do ritual: 2026-12-28 (seg) a 2027-01-03 (dom), America/Sao_Paulo - ja e a linha-exemplo datada de fechamento-template.csv; ritual na segunda 2027-01-04, 10h SP: (1) serie diaria 7d seg-dom pos-B3 (nao periodo=week aberto do resumo), (2) rerodar getMatureScreeningAttendance para o anexo, (3) reconciliar identidade por sessao + caixa do balcao se houver dado real, (4) assinar Financeiro/Dados. Baseline so comeca na primeira semana com banco_real_ou_sintetico=real; meta apos 4 semanas reais (regra do Dados).
- Precos: variacoes seguem como cenario ao Pedro (variacoes-preco-cenario.md); vigente 40/20 intocado.
