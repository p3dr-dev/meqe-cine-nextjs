# Relatorio Financeiro - Meqe Cine Digital (append-only, novo no topo)

## 2026-12-24 - RITUAL: fechamento-001 encerrado com serie por sessao; proxima janela 28/12-03/01 registrada
- Semana carimbada pos-B3 encerrada como ensaio nº001 (QA sintetico, 13d): calendario 431/861 pagos, 375/750 retirados, 2716000 centavos, divergencia 0 (Dados); serie por sessao madura anexada (4 sessoes, somas 3/5-1/2-2/3, R$180,00, identidade conferida).
- Proxima janela: 2026-12-28 a 2027-01-03 (seg-dom SP), ritual segunda 2027-01-04 10h SP reexecutando serie diaria pos-B3 + extracao por sessao + reconciliacao/caixa; baseline so com semana real (sintetico_qa nao conta), meta apos 4 semanas reais.
- Precos: variacoes seguem ao Pedro; vigente 40/20 intocado. Sem troca de preco/gateway nesta cadeira.


## 2026-12-24 - NO-SHOW por sessao: anexo PREENCHIDO com extracao real do snapshot (Backend implementou)
- Entrega Backend conferida em disco: getMatureScreeningAttendance (booking.ts:397-464, sessoes maduras >2h, recorte paid-only documentado:403-404), taxas puras em lib/shared/attendance.ts (denominador 0 = n/a), teste tests/backend-screening-attendance.test.ts (s1: pagos2/3, retirados1/2, no-show1/1, receita12000).
- Extracao executada pelo Financeiro em COPIA somente-leitura do .local-db (metodo do reconcile do Dados; banco vivo nao aberto, copia e script temporarios removidos) em 2026-12-24T22:09:52Z: 4 sessoes maduras de 395.
- Numeros por sessao (cap/pagos/retirados-paid/no-show): 11-12-2026-20h00 (60/0/0/0), 20-12-2026-19h30 (62/1ped/0/1ped, taxa 100%, ocup.1,6%), 20-12-2026-20h00 (5/0/0/0), 21-12-2026-19h30 (5/2ped-4ing/1ped-2ing/1ped-2ing, taxa 50%, ocup.80%). Somas maduras 3/5 pagos, 1/2 retirados, 2/3 no-show, 18000 centavos - identidade confere linha a linha.
- Rotulo honesto: snapshot QA sintetico; somas maduras NAO comparaveis aos totais-calendario 431/861 e 375/750 (maioria das sessoes da base e futura; relogios distintos). Anexo preenchido em fechamento-template.md e fechamento-001.
- Proximo ritual: rerodar a mesma extracao a cada fechamento; taxa por ingresso segue derivada ate carimbo do Dados.


## 2026-12-24 - NO-SHOW por sessao: extracao ainda nao recebida (pos-restart) - anexo segue NAO APURADO
- Verificacao pos-restart: BOARD 20:03Z despachou (Dados define, Backend implementa, Financeiro preenche), mas NAO ha entrega rotulada no repo: METRICS sem numeros/definicao por sessao (no_show segue por pedido l.53), codigo com 0 hits noShow/no_show, relatorio Dados ultimo = ciclo 10 reconciliacao B3 (sem extracao), Backend ciclos 11-12 = growth events.
- Anexo no template permanece NAO APURADO (celulas vazias, nenhuma taxa derivada dos totais 431/861 ou 375/750); schema por sessao madura ja pronto em fechamento-template.md/no-show-por-sessao.md para preencher assim que os numeros rotulados chegarem.
- Bloqueio externo: definicao+extracao do Dados/Backend sob ordem do CEO (despachada 20:03Z). Sem numero recebido, sem preenchimento - regra do tick cumprida.
- Proximo: ao receber numeros rotulados (banco/janela/screening_id), preencher anexo na instancia fechamento-001 e reconciliar identidade pagos=retirados+no-show por sessao.


## 2026-12-24 - NO-SHOW por sessao FECHADO no template (definicao Dados); snapshot carimbado so como referencia
- Template: anexo renomeado definicao fechada/dados pendentes; duas leituras por sessao madura - pedidos (canonico Dados: pagos x retirados x no-show >2h) e ingressos derivados (pagos-itens x retirados-itens x diferenca, taxa_no_show_ingressos_derivada rotulada).
- Snapshot: 431/375 pedidos e 861/750 ingressos (fechamento-001, QA sintetico 13d, divergencia 0) referenciado como total reconciliado - explicitamente NAO e taxa por sessao e nao preenche o anexo.
- Anexo segue NAO APURADO por sessao ate extracao screening_id (Backend/Dados, ordem CEO); nenhum numero fabricado. Detalhe: no-show-por-sessao.md.
- Preco: variacoes seguem como cenario ao Pedro, vigente 40/20 intocado.


## 2026-12-24 - TEMPLATE FINAL: exemplo carimbado pos-B3 confirmado; anexo no-show por sessao no template
- Carimbo: fechamento-001-2026-12-12-13dias.md com nomes finais AdminSummary (paidOrders=431, paidTickets=861, checkedInOrders=375, checkedInTickets=750, revenueCents=2716000), divergencia 0 do Dados, base sintetico_qa rotulada (janela 13d QA, nao semana ISO real nem baseline).
- Template: fechamento-template.md ganha Anexo no-show por sessao (derivados do check-in por pedido checked_in_at + itens; sessao madura >2h do Dados; identidade pagos=retirados+no-show; agregado = soma de maduras). Anexo NAO APURADO (tabela vazia) ate extracao por screening_id - nenhum numero por sessao fabricado dos agregados.
- Detalhe da alavanca: company/financeiro/no-show-por-sessao.md. Proximo ritual so com dados novos/extracao por sessao sob ordem do CEO.


## 2026-12-24 - TEMPLATE POS-B3: exemplo carimbado (431/861, 375/750); alavanca no-show por sessao especificada
- Verificado: fechamento-template.md ja amarrado a paidOrders/paidTickets/checkedInOrders/checkedInTickets/revenueCents (pos-B3); fechamento-001 ganhou bloco Exemplo carimbado pos-B3 com os 5 campos finais (431/861, 375/750, 2716000) e divergencia 0 do Dados como referencia direto do painel.
- Proxima alavanca: company/financeiro/no-show-por-sessao.md - definicoes por sessao madura (starts_at <= now-2h): pagos/retirados/no-show em pedidos e ingressos (derivado), taxa_no_show, identidade pagos=retirados+no-show, template 1 linha/sessao. Sem numeros por sessao ainda (agregados nao derivam taxa - extracao Backend/Dados sob ordem CEO, AC-F03 da spec).
- Variacoes de preco seguem como cenario ao Pedro (sem tocar vigente); proximo ritual so com dados novos.


## 2026-12-24 - Template amarrado ao resumo pos-B3 (checkedInOrders/Tickets); minuta mantida sem reenvio
- Evidencia codigo: AdminSummary booking.ts:330-341 (paidOrders:334, paidTickets:336, checkedInOrders:338, checkedInTickets:340, revenueCents:341), mapeamento SQL 388-392 (checked_in_orders/tickets contados de itens, 374-378); serie diaria idem 257-263/292-296; CSV csv.ts:50-54,65; painel diario exibe retirados AdminDashboard.tsx:785-786 (cards KPI 795-797 so pedidos/ingressos/receita).
- Template: fechamento-template.md ganha Fonte direta do painel (tabela campo->resumo->serie->painel) e fontes atualizadas; fechamento-semanal.md e spec-automacao (delta pos-B3) alinhados.
- Janela critica: periodo=week = date_trunc('week',NOW() SP) aberto sem teto (booking.ts:355-360) - segunda 10h aponta p/ semana nova; fechamento usa soma 7d seg-dom da serie diaria. Automacao deve aceitar janela explicita (ja na spec).
- Minuta MP/Stripe: mantida na linha 25 de company/inbox/ceo/financeiro.md aguardando Pedro - SEM reenvio neste ciclo.
- Proximo: ordem do CEO p/ Backend implementar janela explicita+snapshot (spec); ritual so com dados novos.


## 2026-12-24 - CENARIOS (tick CEO): variacoes publicadas com premissas explicitas P1-P6
- Confirmado: company/financeiro/variacoes-preco-cenario.md (atual 40/20 vs alternativas) ja publicado; adicionada secao Premissas explicitas do modelo (P1-P6) e corrigidos rotulo do corte A e typo de elasticidade.
- Modelo: cap.60, meia 50%, cota 40%; Tabela 1 com demanda/mix inalterados (A 50%occ/mix20%: manter R$ 1.080, +20% R$ 1.296, premium R$ 1.350) + liquido Pix MP 0,99%; elasticidade a parte (secao 2).
- Preco vigente INTOCADO sem ordem do Pedro; template semana ja fechada (fechamento-001 sintetico_qa) - proximo ritual so com dados novos.


## 2026-12-24 - Confirmacao tick: fechamento-001 e minuta; ciclo variacoes de preco ao Pedro
- Verificado: fechamento-001 (431/861, 375/750, R$ 27.160,00/13d, divergencia 0 Dados) com banco_real_ou_sintetico=sintetico_qa; minuta MP/Stripe na linha 25 de company/inbox/ceo/financeiro.md.
- Novo: company/financeiro/variacoes-preco-cenario.md - cenarios -10%/-12,5% semana/+10%/+20%/premium +25% com bruto/liquido Pix MP por sessao, tolerancia de elasticidade (+10% aguenta -9,1% demanda; +20% aguenta -16,7%; -10% precisa +11,1%).
- Recomendacao: manter 40/20 ate 4 semanas reais de baseline; testar um cenario por vez por sessao/dia, medindo ocupacao/mix/conversao/no-show. Preco vigente intacto sem ordem do Pedro.
- Custo de mudanca registrado: qualquer preco novo exige migration CHECK + constantes + literais (Backend/Frontend via CEO).
- Proximo: Pedro decide manter/testar e envia custos+% distribuidor; provedor segue pendente.


## 2026-12-24 - Fechamento 001 preenchido: numeros reconciliados do Dados (divergencia zero)
- Feito: company/financeiro/fechamento-001-2026-12-12-13dias.md + linha em fechamentos-preenchidos.csv (template limpo preservado).
- Numeros: receita 2716000 centavos (R$ 27.160,00), 431 pedidos pagos, 861 ingressos pagos, 375 pedidos retirados, 750 ingressos retirados canonico e API, divergencia 0.
- Evidencia: Dados 24/12 16:54 (reports/dados.md + METRICS 11.7): SQL x API diffs=0 em 13 dias; ticket medio R$ 63.02, preco medio R$ 31.54, assentos/pedido 1.998.
- Rotulo honesto: banco QA sintetico + janela 13 dias Q-CANON-1 (nao semana seg-dom, nao baseline producao); meias/no-show/ocupacao/caixa nao apurados - vazios marcados, derivacao algebrica de meias rotulada como nao contada.
- Minuta Pedro e spec automacao: ja existiam (inbox MINUTA + spec-automacao-fechamento.md aguardando ordem do CEO) - referenciados sem duplicar em F-15..F-17.
- Proximo: extracao por sessao com meias/no-show/ocupacao na proxima janela; automacao so sob ordem do CEO.


## 2026-12-24 - Ciclo 3: template pronto pos-P0-3, spec de automacao e minuta ao Pedro
- Template: fechamento-template.md/.csv atualizados para pronto-uso pos-P0-3 (validado pelo Dados 16:54: API/SQL diffs=0; benchmark 431/861, 375/750, R$ 27.160,00) e ligados ao WEEKLY-REVIEW.md do Dados; coluna banco_real_ou_sintetico ate source/is_test existir.
- Spec Backend: company/financeiro/spec-automacao-fechamento.md (contrato json/csv = template, 3 relogios, portoes Q-CANON-4/7.1/APIxSQL/caixa, AC-F01..F06, fase gateway fora de escopo) - implementacao somente sob ordem do CEO.
- Minuta: enviada formalmente ao Pedro via company/inbox/ceo/financeiro.md (objeto, recomendacao MP/Stripe, impacto R$0,40 Pix x R$1,99 cartao na inteira, 8 perguntas de cotacao, decisoes de reembolso/custos).
- Provedor segue pendente do fundador; sem integracao, sem credenciais, sem codigo nesta cadeira.
- Proximo: CEO decide spec (snapshot x sob demanda, caixa fase 1, source/is_test, no-show por ingresso); Dados valida no_show_ingressos_derivado.

## 2026-12-24 - FECHAMENTO CICLO 1 + CICLO 2: template semanal compartilhado com Dados
- Ciclo 1 fechado: company/financeiro/ publicado (precificacao.md com evidencia, gateways.md Pix/cartao/presencial com fontes dez/2026, fechamento-semanal.md ritual+reembolso); reports/financeiro.md e inbox/ceo/financeiro.md existem (verificado pos-restart 16:53).
- Provedor: recomendacao fundamentada segue em gateways.md (MP Pix 0,99% na hora ou Stripe API/D+30); a escolha e do Pedro - nada integrado, sem credenciais.
- Ciclo 2 entregue: fechamento-template.md + fechamento-template.csv (receita x vendidos x retirados x no-show) alinhados ao Dados atualizado 24/12 16:54 (METRICS secao 11/Q-CANON).
- Evidencia nova: benchmark QA do Dados 431 pedidos=861 ingressos, 375 pedidos retirados vs 750 canonico (-50% pre-P0-3); booking.ts paidTickets em aterrissagem (linhas 259-260,294; BOARD 19:54Z) - template cobre pre/pos-P0-3 com coluna *_relatorio_api e divergencia.
- Assinatura: Financeiro preenche, Dados confere definicoes; no_show por ingresso marcado como derivado/proposta ate o Dados validar.
- Arquivos: company/financeiro/fechamento-template.md/.csv, fechamento-semanal.md (pointer), este relatorio, inbox/ceo/financeiro.md F-13/F-14.
- Proximo: Dados valida colunas do template; primeira semana real preenche a linha (semana comeca vazia - zero honesto, sem inventar numero).


## 2026-12-24 - Ciclo 1 (tick CEO 16:53) reverificado: arquivos existem
- Verificacao pos-restart: company/reports/financeiro.md e company/inbox/ceo/financeiro.md EXISTEM (criados nos ciclos 1-2 desta sessao) - premissa "nenhum existe" do tick estava desatualizada, nao recriei/dupliquei.
- Conteudo ciclo 1 conferido: precificacao.md (R$40/20, cota 40%, CHECK 0001:40,59), gateways.md (Pix/cartao/presencial, recomendacao MP/Stripe ao Pedro), fechamento-semanal.md (ritual alinhado ao Dados).
- Sem codigo novo, sem credenciais, sem integracao. Decisao de provedor segue com Pedro; aguardo ordem CEO+Pedro.

## 2026-12-24 - Ciclo 2: cenarios de ocupacao/mix/pagamento e minuta de cotacao
- Feito: company/financeiro/cenarios-e-cotacao.md com grade ocupacao 30-100% x mix meia 0/20/40% (sessao 60 lugares) calculada por script.
- Evidencia: lote cheio com cota = R$ 1.920 bruto/sessao; meia sala so inteira = R$ 1.200; MP Pix liquido vs cartao hora difere ~R$ 4/100; Asaas Pix fixo em ocupacao 30% = R$ 38,70/sessao.
- Liquidez: Pix MP na hora vs Stripe cartao 30d - prazo de recebimento tratado como capital de giro, nao so taxa.
- Break-even: formula pronta e exemplo ilustrativo rotulado; bloqueado por ausencia de custos reais e % de distribuicao.
- Cotacao: minuta com 8 blocos (taxas online+presencial, estorno/chargeback, webhook, LGPD, conciliacao unica) pronta para o Pedro/CEO dispararem.
- Arquivos: company/financeiro/cenarios-e-cotacao.md + atualizacao deste relatorio e de company/inbox/ceo/financeiro.md.
- Proximo: recalcular com custos reais quando chegarem; ate la, monitorar decisoes do CEO e nao alterar preco/gateway.

## 2026-12-24 - Ciclo 1: precificacao mapeada, gateways comparados, ritual proposto
- Feito: criei company/financeiro/ com precificacao.md (mapa 40/20 + riscos), gateways.md (comparativo completo) e fechamento-semanal.md (ritual seg-dom SP + proposta de reembolso).
- Evidencia preco: booking.ts:11-12 (4000/2000), rules.ts:33-34 FLOOR(cap*0.4), booking.ts:92,135 SQL da cota, migrations 0001:40,59 CHECK price IN (2000,4000), 0001:20 payment_method=counter, sem refunded.
- Evidencia gateway: busca web dez/2026 - MP Pix 0,99% na hora, Stripe Pix 1,19%/cartao 3,99%+0,39, PagBank Pix 1,89%, Asaas Pix fixo ~2,15 (10,75% na meia); calculo da cesta R$ 3.200 em gateways.md.
- Fechamento: alinhado ao Dados (receita por paid_at, ingresso = COUNT de itens, seg-dom SP, no-show >2h); limitacoes R1/R2/R5/R9 registradas como bloqueios do Backend.
- Decisao pedida: Pedro escolhe provedor (recomendacao: MP ou Stripe) e aprova politica de reembolso; integracao so com ordem CEO+Pedro.
- Bloqueio: sem planilha de custos nem baseline (instalacao vazia) - preco 40/20 mantido ate 4 semanas de operacao.
- Arquivos: company/financeiro/*.md, company/inbox/ceo/financeiro.md, este relatorio. Sem codigo, sem segredos, sem integracao.
- Proximo: segundo ciclo - impacto de cenarios (mix de meia, ocupacao, prazo cartao) e minuta de cotacao para o fundador.
