# Relatorio Financeiro - Meqe Cine Digital (append-only, novo no topo)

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
