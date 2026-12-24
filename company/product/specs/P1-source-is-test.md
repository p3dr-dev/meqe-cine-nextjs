# Spec P1-9 - Marcador source/is_test no pedido

Status: detalhada por Produto em 2026-12-24 a partir da especificação FECHADA de Dados (company/data/P1-SOURCE-IS-TEST.md); pronta para o Backend implementar na sequência (ordem na fila é do CEO/CTO) · Autor: Head de Produto (CPO)
Prioridade: P1 (item separado por decisão do CEO no BOARD, 19:55Z) · Roadmap: P1-9 · Fora de: P0-1/GT-BE-01 e P0-3
Áreas: Dados (definições numéricas), Produto (esta spec/UX), Backend (migration/preenchimento/filtro), Frontend (filtro/badge admin), UX/UI, QA, Segurança (revisão do preenchimento server-side)

## 1. Problema

cinema_orders não tem marcador de origem/teste (especificação de Dados, seção 1; migrations 0001-0009 sem a coluna). Até hoje o e2e compartilha o banco de desenvolvimento, então pedido de teste, seed e demo contaminam os KPIs locais do mesmo jeito que um pedido real, e nenhuma leitura consegue excluir teste de forma confiável. A regra de dados de company/product/METRICS.md ("Excluir pedidos de teste/E2E") existe no papel, mas sem coluna ela é inexequível. O ritual semanal de Dados e o fechamento do Financeiro dependem dessa separação.

## 2. Contrato de dados travado (especificação de Dados)

- Migration aditiva em cinema_orders: source TEXT NOT NULL DEFAULT 'unknown' com CHECK (source IN ('web','box_office','e2e','seed','import','unknown')); is_test BOOLEAN NOT NULL DEFAULT FALSE.
- Sem índice parcial na v1 (volume não justifica hoje, METRICS R11 de Dados); o Backend só cria índice se justificar com medição, sem mudar comportamento.
- Preenchimento sempre server-side, nunca do payload do cliente (campo enviado pelo cliente é ignorado):
  - web: fluxo público de reserva (createReservation) -> is_test=false
  - box_office: venda de bilheteria pela equipe -> is_test=false (valor reservado: hoje o admin não cria pedidos, só confirma/cancela/check-in; nenhum fluxo novo de criação nasce neste item)
  - e2e: scripts de teste automatizado -> is_test=true
  - seed: massa sintética/demo -> is_test=true
  - import: carga externa; is_test conforme o lote (real=false, ensaio=true), decidido por quem opera a carga e registrado no fechamento da carga
  - unknown: legado sem origem conhecida (default do backfill)
- Ambiente: default seguro lido só no servidor via env (proposta de Dados: MEQE_ORDER_SOURCE/MEQE_IS_TEST; o Backend confirma os nomes finais equivalentes, sempre server-side) para bancos locais/QA nascerem marcados sem depender da disciplina de cada script.
- Backfill: pedidos existentes recebem source='unknown', is_test=false. Não inventar origem retroativa, não apagar nem reclassificar linha silenciosamente; o .local-db atual permanece declarado sintético/demo até existir carga real.

## 3. UX e filtro no admin (detalhe de Produto)

Nomes exibidos (nunca o código cru na tela; o código cru vai só no CSV de auditoria):
- web -> "Web"; box_office -> "Bilheteria"; e2e -> "E2E"; seed -> "Seed/demonstração"; import -> "Importação"; unknown -> "Não informado".

Comportamento por superfície:
- Resumo (KPIs) e Relatório: padrão sem testes (is_test=false, incluindo unknown como produção, coerente com o backfill). O bloco Relatório ganha a legenda visível "Sem pedidos de teste" quando o padrão está ativo. Sem controle novo nessas telas na v1 (o filtro auditável mora na Bilheteria).
- Bilheteria (lista de pedidos): padrão "Todos" (superfície operacional, não KPI), com filtro segmentado em três opções: "Sem testes" (is_test=false), "Todos", "Só testes" (is_test=true). Pedido de teste exibe o selo textual "Teste" ao lado do status (nunca só cor). Ações existentes (pagar/cancelar/check-in) funcionam igual nos dois conjuntos em ambiente de teste; em produção a opção "Sem testes" é o padrão de leitura recomendado pelo rodapé explicativo abaixo.
- Exportações: o CSV do Relatório (P0-3, 6 colunas canônicas) NÃO muda de colunas - segue com os valores já filtrados por padrão. O CSV de pedidos da Bilheteria ganha as colunas source e is_test (valores crus) sempre, e as linhas seguem o filtro selecionado.
- Ajuda: texto curto no painel, junto ao filtro da Bilheteria e à legenda do Relatório: "Pedido de teste (E2E, seed ou importação de ensaio) não entra nos indicadores. Ele só aparece aqui com o filtro ativado." Sem copy voltada ao cliente final (nada muda em FAQ/loja; o Suporte não precisa de roteiro novo para isto).
- Acessibilidade: opções do filtro como segmented control com aria-pressed (padrão existente do painel), selo "Teste" em texto, legenda legível por leitor de tela. Detalhamento visual é da UX/UI, sem mudar este comportamento.
- Sem reclassificação manual na v1: o painel não ganha botão para virar is_test/source de um pedido. Origem errada se corrige na fonte (script/env/carga) e se registra; reclassificar pedido manualmente exigiria spec e auditoria próprias, fora deste item.

## 4. Impacto em métricas (Dados define, Produto registra)

- Métrica-norte e apoios (company/product/METRICS.md), Q-CANON-1/2/3 e conciliador de Dados, getAdminSummary/getReportSeries/getDailyReport e o fechamento semanal do Financeiro passam a excluir is_test=true POR PADRÃO (AND NOT is_test), com a exclusão declarada em nota de rodapé/caption de cada leitura.
- Dataset local existente não muda de total: o backfill marca tudo unknown/false, então os números canônicos atuais (431/861 pagos, 375/750 retirados) seguem idênticos até nascer pedido marcado como teste. Depois disso, a divergência zero passa a ser medida contra o SQL filtrado.
- Funil (RF-6 de P0-1): o denominador P (pedidos criados) exclui is_test depois deste item, alinhando com os eventos não-teste do GT-BE-01 (is_test de cinema_growth_events, server-side, é outra coluna em outra tabela e permanece como está - BOARD 20:03Z). Até a implementação, a assimetria está documentada por Dados; depois dela, Dados atualiza a definição da coorte.
- Financeiro: o fechamento semanal exclui teste por padrão; a ressalva "banco sintético" dos fechamentos atuais continua até existir dado real marcado - este item não fabrica baseline de produção.
- Guardrails futuros (ex.: conflito do P1-8 quando for medido): tentativas/pedidos de teste fora das taxas de produção pelo mesmo marcador, conforme a definição numérica que o Dados publicar.

## 5. Tarefas executáveis

Backend:
- B1. Migration aditiva (colunas do contrato da seção 2, backfill unknown/false, contagem de linhas preservada) e preenchimento server-side em createReservation (web/false) com fontes internas para e2e/seed/import e defaults por env só no servidor (box_office reservado, sem fluxo novo). Aceite: CA-1, CA-2, CA-3, CA-9.
- B2. Filtro padrão NOT is_test em getAdminSummary, getReportSeries e getDailyReport, com opção interna de auditoria (incluir testes) só para a Bilheteria/exportação, nunca via payload do cliente. Aceite: CA-4, CA-5.
- B3. Bilheteria: parâmetro de filtro da listagem (sem_testes/todos/so_testes) e colunas source/is_test no CSV de pedidos. Aceite: CA-6.
- B4. Testes do Backend com prefixo backend-: web/e2e/seed/import, payload forjado ignorado, KPI filtrado contra SQL, backfill sem perda. Aceite: CA-1 a CA-5, CA-9.

Frontend/UX:
- F1. Filtro segmentado da Bilheteria (padrão Todos), selo "Teste" em texto nas linhas de teste e nomes exibidos da seção 3. Aceite: CA-6, CA-8.
- F2. Legenda "Sem pedidos de teste" no Relatório e texto de ajuda do filtro nos dois lugares. Aceite: CA-7, CA-8.

QA:
- Q1. E2E/UI: pedido público nasce web/false e aparece no padrão; pedido e2e nasce marcado, sai dos KPIs/relatório e aparece só com filtro (badge + Só testes); forjamento via payload não altera origem; CSV do relatório mantém 6 colunas com valores filtrados; CSV de pedidos traz source/is_test conforme o filtro. Aceite: CA-2 a CA-8.
- Q2. Regressão P0-3: sobre o dataset existente (backfill), totais canônicos inalterados e reconciliação filtrada divergência zero; com pedido de teste pago criado no cenário, KPI padrão não o conta e o modo auditoria conta. Aceite: CA-4, CA-5, CA-9.

Dados:
- D1. Após a implementação, aplicar AND NOT is_test a Q-CANON-1/2/3 e ao script de reconciliação (modo padrão) e atualizar o denominador P da coorte RF-6, confirmando divergência zero nas duas comparações. Aceite: CA-4, CA-10.

## 6. Critérios de aceite

- CA-1. Migration aditiva aplicada sobre base existente sem apagar/reclassificar linhas: todas as linhas antigas ficam unknown/false e a contagem total é a mesma de antes.
- CA-2. Preenchimento por canal: reserva pública = web/false; script e2e = e2e/true; seed = seed/true; importação de ensaio = import/true e de negócio = import/false, conforme decidido e registrado por quem opera a carga.
- CA-3. Payload do cliente com source/is_test é ignorado: nenhum pedido muda de origem/teste por campo enviado pela requisição pública.
- CA-4. KPIs (resumo, série, diário) excluem is_test por padrão e reconciliam com divergência zero contra o SQL filtrado AND NOT is_test, nos períodos hoje/semana/tudo.
- CA-5. CSV do Relatório mantém as 6 colunas canônicas de P0-3, com valores já filtrados; criar um pedido de teste pago no cenário não altera os totais do padrão.
- CA-6. Bilheteria: filtro Sem testes/Todos/Só testes funciona nas três opções, selo "Teste" legível aparece nas linhas marcadas e o CSV de pedidos exporta source/is_test seguindo o filtro.
- CA-7. Legenda "Sem pedidos de teste" visível no Relatório no padrão e texto de ajuda do filtro presente na Bilheteria, explicando a exclusão sem jargão de banco.
- CA-8. Filtro com aria-pressed, selo em texto (nunca só cor) e jornada do filtro concluível só por teclado.
- CA-9. Regressão: sobre o dataset pré-migração, totais canônicos (431/861 pagos, 375/750 retirados na janela local) inalterados; nenhuma leitura existente muda de valor só pelo backfill.
- CA-10. Dados atualiza Q-CANON/script e a coorte do funil (denominador sem testes) após a implementação, com a divergência filtrada em zero registrada por ele - sem declarar baseline de produção a partir do banco local.

## 7. Não-objetivos

- Não reabrir o P0-3 (contrato de contagem e CSV de 6 colunas intactos) nem travar o P0-1/GT-BE-01 (is_test de cinema_growth_events fica como está).
- Sem warehouse, sem captura retroativa de origem, sem reclassificação manual de pedido no painel, sem índice parcial sem medição que justifique.
- Sem mudança voltada ao cliente final (checkout, reserva pública e FAQ não mudam; o marcador é interno/admin).

## 8. Fatiamento

- Fatia 1 (Backend): B1+B2 - migration, backfill, preenchimento e filtro padrão dos KPIs, com testes backend-.
- Fatia 2 (Frontend/UX): F1+F2 - filtro/selo na Bilheteria, legenda no Relatório e nomes exibidos.
- Fatia 3 (QA/Dados): Q1+Q2 e D1 - cenários marcados de ponta a ponta e reconciliação filtrada oficial.

## 9. Aberto (não bloqueia a Fatia 1)

- Nomes finais das variáveis de ambiente do default seguro (proposta de Dados: MEQE_ORDER_SOURCE/MEQE_IS_TEST) - o Backend confirma equivalentes server-side; comportamento não muda.
- box_office só ganha uso quando existir criação de pedido pela equipe; até lá o valor fica reservado no CHECK.
- Índice parcial (created_at) WHERE is_test só entra com medição de volume posterior (Dados, R11).
