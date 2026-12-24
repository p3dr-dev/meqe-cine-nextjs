# Spec de automacao do fechamento semanal - para o Backend (sem codigo do Financeiro)

Status: SPEC (24/12/2026) | Implementacao SOMENTE sob ordem expressa do CEO ao Backend | Financeiro especifica, Dados valida definicoes, QA testa, Seguranca revisa
Fontes canonicas: company/data/METRICS.md secao 11 (Q-CANON-1/2/3/4) e 7.1, company/data/WEEKLY-REVIEW.md, company/financeiro/fechamento-template.md/.csv, spec P0-3 pedidos x ingressos
Fora de escopo desta spec: integracao de gateway (decisao do Pedro pendente), UI do painel (Frontend), status refunded (roadmap Backend/CEO)

## 1. Objetivo
Gerar, sob demanda do admin toda segunda, o fechamento da semana seg-dom (America/Sao_Paulo) com os MESMOS numeros do template manual: receita x vendidos x retirados x no-show, reconciliado API x SQL com tolerancia zero, exportavel em CSV identico ao template.

## 2. Contrato funcional proposto (Backend desenha a rota final no padrao admin existente)
- Entrada: semana ISO (data inicial seg) ou dias=7 equivalente; formato json|csv; janelas explicitas devolvidas na resposta (inicio/fim SP e parametros das queries). Delta pos-B3: os campos ja existem no AdminSummary (paidOrders/paidTickets/checkedInOrders/checkedInTickets/revenueCents, booking.ts:330-341,388-392) e na serie diaria/CSV - a automacao adiciona janela fechada explicita seg-dom (periodo=week atual e aberto, booking.ts:355-360), snapshot e caixa; nao precisa criar campo novo de retirada.
- Saida json: objeto fechamento com campos do template (secao 3) + metadados (gerado_em, gerado_por admin, fonte SQL, divergencias[]).
- Saida csv: header EXATAMENTE igual a fechamento-template.csv (ordem das colunas nao muda sem avisar Financeiro/Dados).
- Auth: somente admin autenticado (mesmo padrao de /api/admin/resumo e /relatorio); sem dados pessoais (sem nome/telefone/email de comprador - so agregados).
- Disparo: manual segunda 10h SP na fase 1 (sem cron externo); agendamento e fase 2 com DevOps/CEO.

## 3. Campos e formulas (dinheiro em centavos inteiros; medias so na exibicao)
| Campo | Formula canonica |
|---|---|
| receita_realizada_centavos | SUM(total_cents) paid por paid_at na janela |
| pedidos_pagos / ingressos_pagos / meias_pagas / inteiras_pagas | COUNT orders paid / COUNT itens paid / FILTER half / FILTER full |
| mix_meia | meias_pagas / ingressos_pagos |
| preco_medio_ingresso_centavos / ticket_medio_pedido_centavos / assentos_por_pedido | receita/ingressos; receita/pedidos; ingressos/pedidos (arredondamento half-up so na exibicao; somas sempre exatas em centavos) |
| pedidos_retirados / ingressos_retirados_canonico | COUNT orders checked_in_at na janela / COUNT itens desses pedidos |
| ingressos_retirados_relatorio_api + divergencia | valor do relatorio atual menos canonico (deve ser 0 pos-P0-3) |
| no_show_pedidos | paid com sessao iniciada ha >2h e checked_in_at nulo (por pedido - definicao atual do Dados) |
| no_show_ingressos_derivado | itens dos pedidos no-show (derivado; Financeiro propoe, Dados valida a definicao antes de virar contrato) |
| ocupacao_agregada | SUM(vendidos)/SUM(capacidade) das sessoes da janela |
| estornos_centavos / chargebacks_centavos / receita_liquida_centavos | fase 1: 0 com flag nao_representado (sem refunded no sistema hoje); fase 2 pos-gateway: liquidacao do provedor casada por id do pagamento |
| caixa_balcao_conferido_centavos / divergencia_caixa_centavos | contagem fisica da bilheteria digitada pelo operador (fase 1); divergencia = receita_realizada - caixa |

Tres relogios obrigatorios e rotulados na saida: caixa por paid_at, retirada por checked_in_at, sessao por starts_at. Nunca somar visoes de relogios diferentes sem rotulo.

## 4. Portoes de reconciliacao (o fechamento so sai como CONFERIDO se todos passarem)
1. Q-CANON-4 (integridade P0-3): pagos_sem_itens=0, pagos_total_diverge_itens=0, retirados_nao_pagos=0.
2. Integridade 7.1: paid_at nulo/anterior a created_at = 0; capacidade declarada == assentos reais por sessao.
3. API x SQL: diff por celula = 0 nas 6 colunas canonicas da serie e no resumo (protocolo METRICS secao 11).
4. Caixa: divergencia_caixa != 0 vira item aberto (dono/prazo), nunca ajuste auto.
Se qualquer portao falhar: resposta sai com status=divergente e lista violações; assinatura de Financeiro/Dados fica registrada fora do sistema ate existir fluxo (fase 2).

## 5. Persistencia e auditoria (decisao de desenho do Backend/CTO)
- Recomendacao Financeiro: snapshot semanal append-only (uma linha por semana, gerada_em, gerado_por, hash/valores) para o numero assinado nao mudar sob instabilidade de dados; correcao = nova versao com motivo, nunca overwrite silencioso.
- Registrar operador em toda acao de bilheteria (fecha R13 do Dados) e tickets de teste: se o CEO aprovar source/is_test (proposta do Dados na inbox do CEO), padrao exclui is_test=true dos KPIs e o fechamento declara o filtro aplicado.
- Indices em paid_at/checked_in_at: Backend/CTO avaliam (risco R11); spec nao impoe migration.

## 6. Criterios de aceite (QA cobre; Financeiro e Dados conferem)
- AC-F01 Benchmark QA: janela completa reproduz 431 pedidos pagos, 861 ingressos pagos, 375 pedidos retirados, 750 ingressos retirados, 2.716.000 centavos - identico em SQL, json e csv (diffs=0).
- AC-F02 Fronteiras SP: paid_at seg 00:00:00 incluido, dom 24:00 excluido; checked_in_at idem na sua janela.
- AC-F03 No-show: fronteira de 2h apos starts_at; pedido pago retirado nunca conta como no-show.
- AC-F04 Semana vazia: zeros (nao nulos), mix/medias = 0 ou nulo rotulado, fechamento assina como semana sem venda.
- AC-F05 Mix: meias pagas nunca excedem a cota da sessao sem item de incidente (guardrail do WEEKLY-REVIEW).
- AC-F06 CSV identico ao template (header+ordem); json agrega sem dados pessoais; acesso sem sessao admin = negado.

## 7. Perguntas ao CEO antes de implementar
1. Snapshot append-only ou calculo sob demanda? (recomendo snapshot) 2. Quem digita o caixa do balcao na fase 1 e onde (painel/planilha)? 3. source/is_test aprovado entra nesta entrega ou depois? 4. no_show por ingresso vira metrica oficial (definicao do Dados) ou fica derivado rotulado?
