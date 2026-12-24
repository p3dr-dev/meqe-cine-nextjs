# Fechamento semanal e politica de reembolso - Meqe Cine

Status: PROPOSTA do Financeiro (24/12/2026), pendente aprovacao do CEO/Pedro. Definicoes canonicas: company/data/METRICS.md (Dados).
Dono do ritual: Financeiro. Dono das definicoes: Dados. Correcoes de sistema: Backend/CTO. Atendimento: Suporte.

## 1. Regra de ouro (canonica do Dados)
- Receita (caixa) = SUM(total_cents) de pedidos paid, pela data paid_at. Receita de sessao = mesma soma por screening_id. Nao intercambiar.
- Ingresso vendido/pago = COUNT em cinema_order_items de pedidos paid. NUNCA COUNT de pedidos.
- Semana = segunda a domingo, fuso America/Sao_Paulo.
- Pedido != ingresso (1 pedido = 1 a 10 assentos). Todo rotulo de ingresso vem dos itens.

## 2. Ritual (toda segunda, 10h SP, semana anterior seg-dom)
1. Extrair do sistema (apos correcoes P0-3 do Backend): receita bruta realizada, pedidos pagos, ingressos pagos, meias/inteiras pagas (mix), ticket medio por pedido, preco medio por ingresso, assentos por pedido, receita por sessao, ocupacao agregada.
2. Extrair retiradas e no-show: retirados por pedido E por ingresso; no-show = pagos de sessoes iniciadas ha >2h com checked_in_at nulo (definicao atual do Dados, por pedido - expandir por ingresso quando o Backend separar).
   Limitacao conhecida ate a correcao: hoje checked_count conta PEDIDOS (booking.ts:272,291) e o CSV chama de ingressos_retirados (Dados R2). Ate corrigir, publicar os dois numeros rotulados, nunca um so como ingresso.
3. Conferencia de bilheteria/meia: quantidade de meias conferidas manualmente x meias pagas; hoje verifiedHalfSeats nao persiste (Dados R5) - enquanto isso, bilheteria registra em planilha simples (data, pedido, operador) ate o Backend persistir.
4. Reconciliacao de integridade (queries 7.1 do Dados): total do pedido x soma dos itens; pago sem assento sold; sold ligado a nao pago; paid_at nulo ou anterior a created_at; capacidade declarada x assentos reais. Divergencia > R$ 0,00 = fechamento NAO assinado.
5. Reconciliacao de caixa: receita do sistema (paid) x dinheiro/Pix conferido no balcao (hoje a unica fonte; CSV de pedidos NAO e livro-caixa, Dados R1). Depois do gateway: + relatorio do gateway (bruto, taxa, liquido, estornos, chargebacks) x pedidos paid casados por id do gateway.
6. Publicar 1 pagina: semana ISO, os numeros acima, divergencias e acao, receita liquida separada (bruta - estornos confirmados - chargebacks, nunca compensar em silencio).
7. Assinaturas: Financeiro fecha; Dados confere definicoes; CEO recebe o link/arquivo em company/inbox/ceo/financeiro.md quando ha divergencia ou decisao.

## 3. Politica de reembolso/estorno (PROPOSTA - nao vigente ate Pedro/CEO aprovarem)
- Hoje: pedido pago NAO tem cancelamento/estorno no sistema (so held pode ser liberado; sem status refunded). Devolucao em dinheiro hoje so com registro manual externo ate o Backend criar o fluxo.
- Proposta pos-gateway: reembolso integral se a sessao for cancelada pelo cinema; integral ate X horas antes da sessao (Pedro define X); parcial proporcional por assento quando o pedido tiver varios; sem reembolso em no-show (pedido pago e nao retirado) salvo decisao do fundador.
- Meia sem documento: na bilheteria, completar para inteira (diferenca R$ 20) ou cancelar conforme a proposta acima - conferir texto publico atual em app/meia-entrada/page.tsx:48.
- Todo reembolso pelo gateway (total/parcial dentro da janela do provedor), nunca Pix manual sem lancamento. Chargeback nao e reembolso: e disputa, com prazo de defesa curto.
- Registrar: pedido, id do gateway, valor, motivo, operador, data. Sem esse registro, Financeiro nao reconcilia.

## 4. Bloqueios conhecidos para o fechamento perfeito
- R1 CSV nao e livro-caixa; R2 retirados conta pedidos; R5 meia sem prova persistida; R6 expiracao preguicosa; R9 total x itens sem CHECK; R13 bilheteria sem autor. Todos ja mapeados pelo Dados; correcoes sao do Backend/CTO via CEO.
- Sem custos (aluguel, folha, distribuicao, impostos) o fechamento e de receita bruta, nao de lucro. Pedir planilha de custos ao CEO/Pedro.

## 5. Template operacional (ciclo 2, compartilhado com Dados)
Use fechamento-template.md + fechamento-template.csv (uma linha por semana seg-dom, centavos). Alinhado ao METRICS do Dados (secao 11/Q-CANON) e ao resumo pos-B3: o fechamento sai direto do painel via AdminSummary checkedInOrders/checkedInTickets + paidOrders/paidTickets/revenueCents (booking.ts:330-341,388-392), somando a serie diaria dos 7 dias seg-dom (periodo=week e a semana corrente aberta, booking.ts:355-360 - nao usar na segunda para a semana fechada). Divergencia historica pre-P0-3 (-375 no benchmark QA) nao se repete pos-B3; meta zero.
