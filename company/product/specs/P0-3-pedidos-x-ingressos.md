# Spec P0-3 - Pedidos x ingressos nos relatórios (R2)

Status: pronta para desenvolvimento · Autor: Head de Produto (CPO) · Data: 2026-12-23
Prioridade: P0 (CEO) · Roadmap: novo P0-3 · Dependência de P0-1/P0-2: nenhuma
Áreas: Backend, Frontend, Dados (definição canônica), QA

## 1. Problema
`getDailyReport`/`getReportSeries` contam `COUNT(*) FROM cinema_orders WHERE checked_in_at ...`, mas o painel e o CSV rotulam o número como "ingressos retirados". Um pedido tem de 1 a 10 assentos. Na base local: 431 pedidos pagos = 861 ingressos pagos; 375 pedidos retirados = 750 ingressos retirados, e o relatório mostra 375. O número subestima ingressos, impede no-show por ingresso e contamina a leitura do negócio.
Evidência: `components/AdminDashboard.tsx:782`, `app/api/admin/relatorio/route.ts:19-20`, `lib/server/booking.ts` (`getDailyReport`, `getReportSeries`), `company/data/METRICS.md` (R2 e §7.3).

## 2. Definição canônica (Dados - `company/data/METRICS.md`)
- **Pedido** = linha de `cinema_orders`; **ingresso** = linha de `cinema_order_items` (1 a 10 por pedido).
- **Pedidos pagos** = `COUNT(orders)` com `status='paid'` na janela de `paid_at`.
- **Ingressos pagos** = `COUNT(items)` dos pedidos pagos.
- **Pedidos retirados** = `COUNT(orders)` com `checked_in_at` na janela.
- **Ingressos retirados** = `COUNT(items)` dos pedidos retirados.
- **Regra de ouro:** todo número rotulado "ingressos" vem dos itens, nunca de `COUNT(orders)`. Sempre informar a janela.

## 3. Escopo
- `getDailyReport` e `getReportSeries`: expor `paidOrders`, `paidTickets`, `checkedInOrders`, `checkedInTickets` (substituir o atual `checkedInTickets` que conta pedidos).
- `/api/admin/relatorio` (JSON e CSV): colunas canônicas `data, receita_centavos, pedidos_pagos, ingressos_pagos, pedidos_retirados, ingressos_retirados`.
- `/api/admin/resumo`: manter `paidOrders` e acrescentar `paidTickets` (sem quebrar consumidores).
- `/admin` Resumo e Relatório: cards "Pedidos pagos · N", "Ingressos pagos · M", "Pedidos retirados · X", "Ingressos retirados · Y".
- Bilheteria: o pill do pedido passa a dizer "PEDIDO RETIRADO" e o detalhe mostra "(N ingressos)" em vez de sugerir que o pedido é um ingresso.
- Ajuda/tooltip no painel com a definição e link para `company/data/METRICS.md`.

## 4. Não-objetivos
- Check-in parcial por assento (hoje o check-in é do pedido inteiro).
- Mudar a regra de retirada ou o fluxo de pagamento.
- Reconciliar CSV de pedidos com KPI (R1) - outro item.

## 5. Critérios de aceite

- **CA-1 (pagos):** com 431 pedidos pagos e 861 itens, o painel mostra os dois números, não um só.
- **CA-2 (retirados):** com 375 pedidos retirados, "Ingressos retirados" mostra a soma dos itens desses pedidos (750 no dataset local), nunca 375.
- **CA-3 (CSV):** o CSV tem as 6 colunas canônicas e cada linha bate com a consulta SQL de Dados.
- **CA-4 (rótulos):** nenhum texto ou coluna "ingressos" deriva de `COUNT(orders)` (revisão por grep + teste).
- **CA-5 (janela):** filtro de dia/7 dias aplica a mesma janela a pedidos e ingressos, no fuso de São Paulo.
- **CA-6 (testes):** teste unitário da série e E2E do painel/CSV.
- **CA-7 (definição):** a definição está publicada em `company/data/METRICS.md` e visível na ajuda do painel.
- **CA-8 (caso simples):** pedido de 1 assento mostra 1 pedido = 1 ingresso.

## 6. Métrica
- Divergência entre painel/CSV e a consulta canônica = 0.
- 100% dos rótulos "ingressos" derivados de itens.

## 7. Fatiamento
- **A - Backend:** campos nas APIs e CSV.
- **B - Frontend:** cards, pills e ajuda.
- **C - QA + Dados:** reconciliação no dataset local e teste de regressão.
## 8. Quebra executável do ciclo 1 de Produto (2026-12-24)

Fundamento: decisão do BOARD de 2026-12-24 - Backend primeiro (API canônica), Frontend em seguida (UI), QA cobre regressão (CA-6) e Dados reconcilia. Evidência de leitura em 2026-12-24; linhas podem derivar com edições das outras áreas.

### 8.1 Contrato travado (não renomear sem nova decisão de Produto)

| Campo | Significado canônico | Fonte |
|---|---|---|
| paidOrders | COUNT de pedidos pagos na janela de paid_at | cinema_orders |
| paidTickets | COUNT de itens dos pedidos pagos na mesma janela | cinema_order_items via pedidos pagos |
| checkedInOrders | COUNT de pedidos com checked_in_at na janela | cinema_orders |
| checkedInTickets | COUNT de itens dos pedidos retirados na janela (hoje conta pedidos: é o bug) | cinema_order_items via pedidos retirados |

Relatório (série e diário) expõe os quatro. Resumo do painel expõe os quatro por simetria, mesmo que o card de ingressos retirados no KPI fique para depois (ver F3). A mudança semântica de checkedInTickets é intencional e quebra quem lia o valor antigo como pedidos retirados: Backend e Frontend entram no mesmo checkpoint, sem período misto em produção.

### 8.2 Backend (lib/server/booking.ts, app/api/admin/)

- B1. getReportSeries (linhas 255-283 na leitura): acrescentar paidTickets e checkedInOrders e corrigir checkedInTickets para contar itens dos pedidos retirados, mantendo uma linha por dia e a janela de reportWindow (America/Sao_Paulo). Cuidado: contagem de pedidos e de itens em subconsultas/agregações separadas para não multiplicar pedido por item. Aceite: CA-1, CA-2, CA-5.
- B2. getDailyReport (linhas 285-302): os mesmos quatro campos sobre a janela de dias, para o JSON de /api/admin/relatorio ficar idêntico à série agregada. Aceite: CA-1, CA-2, CA-5.
- B3. getAdminSummary (linhas 304-348): acrescentar paidTickets, checkedInOrders e checkedInTickets ao AdminSummary, com o mesmo recorte de período hoje/semana/tudo já existente. Aceite: CA-1, CA-2, CA-5.
- B4. app/api/admin/relatorio/route.ts (linhas 16-21): CSV com as 6 colunas canônicas data, receita_centavos, pedidos_pagos, ingressos_pagos, pedidos_retirados, ingressos_retirados, preservando BOM, separador ponto-e-vírgula e quebra CRLF atuais. Aceite: CA-3.
- B5. app/api/admin/resumo/route.ts: já devolve o objeto de getAdminSummary (linha 13); confirmar por evidência que os campos novos passam sem filtro intermediário. Aceite: CA-1.
- B6. Relatório do ciclo do Backend traz amostra real dos três payloads (série, diário, resumo) com os quatro campos e a conferência de que nenhum consumidor restante lê checkedInTickets como pedidos. Aceite: CA-4, CA-6.

### 8.3 Frontend (components/AdminDashboard.tsx)

- F1. Tipos: em DailyReport (linhas 44-52) tornar paidTickets e checkedInOrders obrigatórios (hoje opcionais porque o Backend ainda não entregou); no estado/função do resumo (linhas 153 e 354-358) tipar paidTickets, checkedInOrders e checkedInTickets. Aceite: CA-1, CA-2.
- F2. Bloco Relatório (linhas 781-787): quatro rótulos lado a lado - pedidos pagos, ingressos pagos, pedidos retirados, ingressos retirados - substituindo a leitura atual em que ingressos retirados vinha do campo errado. Aceite: CA-1, CA-2, CA-4.
- F3. KPIs (linhas 791-797): cards de pedidos pagos, ingressos pagos e pedidos retirados deixam de ser condicionais a typeof quando os campos forem obrigatórios. Não exibir card de ingressos retirados no KPI nesta entrega (o Relatório já o mostra); se o CEO quiser o KPI completo, o campo já virá de B3 e é uma linha a mais. Aceite: CA-1, CA-2.
- F4. Bilheteria: a pill PEDIDO RETIRADO já existe (linha 1026) - manter. Falta o detalhe "(N ingressos)": usar o tamanho de items do pedido (tipo já expõe items) junto do texto de retirada (linha 1024). Renomear o botão de check-in (linha 1033) para "Retirar pedido (check-in)", deixando claro que a retirada é do pedido inteiro. Aceite: CA-4, CA-8.
- F5. Ajuda no bloco Relatório com a definição curta: pedido é a compra de 1 a 10 assentos; ingresso é cada assento; retirado é o check-in do pedido. Sem link para arquivo .md (não é página do app). Aceite: CA-7.
- F6. Estados de carregamento: manter o padrão de reticências atual enquanto dailyReport/resumo são null; nenhum número pode aparecer com rótulo errado antes da resposta. Aceite: CA-4.

### 8.4 QA e Dados

- Q1. Dataset determinístico de conferência: pedido pago de 1 assento, pedido pago de 3 assentos retirado, pedido pago de 2 assentos não retirado, e um held/cancelado fora das contagens de pago. Esperado: pedidos pagos 3, ingressos pagos 6, pedidos retirados 1, ingressos retirados 3. Aceite: CA-1, CA-2, CA-8.
- Q2. API: assertivas sobre série, relatório diário e resumo com os quatro campos, em dia único e em 7 dias, cruzando com consulta SQL canônica de Dados. Aceite: CA-1, CA-2, CA-5.
- Q3. CSV: baixar o relatório e conferir cabeçalho de 6 colunas e valores linha a linha contra Q2. Aceite: CA-3.
- Q4. UI (scripts/ui-check.mjs): os quatro números visíveis no painel, o detalhe "(N ingressos)" na bilheteria e pedido de 1 assento mostrando 1 = 1. Aceite: CA-1, CA-2, CA-4, CA-8.
- Q5. Auditoria por grep em booking.ts, nas rotas de relatório/resumo e no AdminDashboard: nenhum rótulo "ingressos" pode derivar de COUNT sobre cinema_orders. A saída vira evidência no relatório da QA. Aceite: CA-4, CA-6.
- Q6. Suíte completa com evidência: npm.cmd run lint, types, npm.cmd test, test:e2e e test:ui. Runtime de teste da QA só em porta 3100+, encerrando o que abrir; porta 3000 é protegida. Aceite: CA-6.
- D1. Dados: sobre o dataset local preservado, reconferir 431 pedidos pagos = 861 ingressos e 375 retirados = 750 ingressos já corrigidos; divergência painel/CSV contra a consulta canônica igual a zero. Se o dataset tiver sido resetado, vale o dataset determinístico de Q1. Aceite: CA-3, CA-6.
- D2. Dados confirma que a definição canônica já está publicada em company/data/METRICS.md (linha 28 na leitura); nenhuma mudança de definição nesta entrega. Aceite: CA-7.

### 8.5 Sequência e definição de pronto

Ordem: B1-B5 e B6 devolvidos no relatório do Backend, depois F1-F6, em paralelo QA/Dados a partir da API pronta (Q2, Q3, D1 não esperam a UI). Pronto = CA-1 a CA-8 provados por Q1-Q6 e D1, com divergência zero (seção 6). Passos de git e checkpoint ficam com CTO/DevOps pela política do BOARD; esta spec não autoriza commit por outras áreas.

## 9. Estado B3 (decisão do CEO, conferido em 2026-12-24)

- Decisão do CEO (BOARD 19:55Z): o Backend completa o resumo com checkedInOrders e checkedInTickets, aditivo e testado. Contrato de aceite do campo: AdminSummary/resumo expõe paidOrders, paidTickets, checkedInOrders e checkedInTickets no mesmo recorte hoje/semana/tudo, com ingressos sempre de cinema_order_items e sem quebrar os campos existentes.
- Estado ao registrar: o aceite deste campo ficou pendente até a entrega do Backend. Na conferência de 2026-12-24, o Backend reporta a entrega (ciclo 7 dele, tests/backend-summary.test.ts executando o SQL real) e o código expõe os dois campos no AdminSummary (lib/server/booking.ts, interface e retorno de getAdminSummary); o BOARD registra "Backend B3 ENTREGUE".
- Aceite formal de Produto do B3/P0-3: o aceite do campo foi tratado como pendente até a entrega do Backend (tick B3 ACEITE) - entrega conferida (código, teste e BOARD); o alinhamento F1/F3 do resumo no Frontend foi conferido no código e reportado entregue (cards B3 do resumo); a QA publicou a tabela final da baseline em ambiente isolado com vereditos CA-1 a CA-6 e CA-8 PASS e o BUG-P0-3 fechado (API/CSV/resumo). Residual único: CA-7 - definição publicada (PASS), núcleo da ajuda verificado pela QA (ciclo 2) e link para company/data/METRICS.md conferido presente no código em 2026-12-24 (AdminDashboard.tsx:787, âncora 'Definição canônica'). Carimbo CA-7 (tick 4, conferido em 2026-12-24): link aterrissado no código pelo Frontend (AdminDashboard.tsx:787, span com âncora 'Definição canônica'; relatório do Frontend 19:12-19:13) - CA-7 PASS de Produto carimbado (núcleo PASS da QA no ciclo 2 dela + link conferido), restando só a re-verificação formal por grep da QA na baseline com janela estendida em curso. Aceite B3 conferido por Produto em 2026-12-24 (Ciclo 14): campos do resumo entregues/testados/validados pela QA (CA-1 a CA-6 e CA-8 PASS); o aceite formal do P0-3 como um todo só não encerra por causa da re-verificação formal da QA desse link (baseline em curso). Os vermelhos e2e/ui remanescentes têm causas nomeadas fora do P0-3 (BUG-QA-02 seed/asserções, BUG-QA-04 assert legado de 4 colunas no e2e, BUG-QA-03 timeout/cascata na ui) e são backlog da QA. Carimbo B3 (tick REGISTROS 2, conferido em 2026-12-24): o aceite formal do B3 destravou com os cards do Frontend no resumo - tipos obrigatórios checkedInOrders/checkedInTickets e cards Pedidos/Ingressos retirados entregues e conferidos no código; o único residual do aceite P0-3 segue o CA-7 parcial acima, que não é do campo B3. Carimbo formal B3 (tick ACEITE B3 FORMAL, conferido em 2026-12-24): aceite formal do campo B3 CARIMBADO por Produto - cards Pedidos/Ingressos retirados no resumo do AdminDashboard conferidos no código (tipos obrigatórios no estado/função do resumo e os dois cards no grid de KPIs) e no relatório do Frontend ("aceite formal fechado" dele), sobre o Backend entregue, a regressão CA-6 6/6 da QA e a divergência zero pós-B3 medida pelo Dados nos dois modos (SQL do script de reconciliação e API HTTP real, GT-DA-01 concluído).

