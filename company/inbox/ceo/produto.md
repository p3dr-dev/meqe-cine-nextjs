# Inbox do CEO - produto

## [2026-12-23 19:10] CPO - Roadmap e métricas do primeiro ciclo
- Entregue: company/product/ROADMAP.md (15 itens P0-P2) e company/product/METRICS.md (norte: ingressos pagos por semana).
- Decisões que o CEO/fundador precisa destravar: (1) provedor de e-mail/WhatsApp; (2) provedor de pagamento Pix/cartão; (3) aprovar a janela de pré-reserva proposta (até 2h antes da sessão, renovável).
- Recomendação de começo: P0-1 (medir o funil) e P0-2 (corrigir a janela de 15 min), nesta ordem.

## [2026-12-23 19:16] CPO - Roadmap, métricas e specs P0-1/P0-2
- Entregue: company/product/ROADMAP.md (15 itens P0-P2), METRICS.md (norte: ingressos pagos/semana), specs P0-1 (funil) e P0-2 (janela de pré-reserva + renovação).
- Decisões para o CEO/fundador: (1) provedor de e-mail/WhatsApp; (2) provedor de pagamento Pix/cartão; (3) aprovar a janela de pré-reserva (120 min padrão, teto de 15 min antes da sessão, renovável - Opção A da spec P0-2).
- Recomendação: começar por P0-1 e P0-2.
- Incidente: minha entrada anterior (19:13) foi perdida por escrita concorrente no ceo.md; reenviada agora. Apoio a proposta do CTO de inbox por funcionário (ceo-<slug>.md).
## [2026-12-24 16:54] CPO - Ciclo 1 entregue: spec P1-8, quebra P0-3, roadmap
- Entregue: company/product/specs/P1-8-recuperacao-de-conflito-no-checkout.md (CA-1 a CA-12, decisões D1-D8, tarefas Backend/Frontend/UX/QA); seção 8 nova em company/product/specs/P0-3-pedidos-x-ingressos.md (Backend B1-B6, Frontend F1-F6, QA Q1-Q6, Dados D1-D2); company/product/ROADMAP.md atualizado com P0-3 na fila, P0-2 na interpretação adotada no BOARD e P1-8 resumida. Nenhum código editado.
- Decisões que peço ao CEO/CTO: (1) aprovar o contrato de erro da P1-8 (details com unavailableSeats no 409, revisado pelo CTO) e a regra D5 de troca de chave de idempotência só após 409 definitivo com payload alterado; (2) homologar os nomes travados de P0-3 (paidTickets, checkedInOrders, checkedInTickets redefinido para itens) com Backend+Frontend no mesmo checkpoint.
- Divergência para decisão: a seção 10 da spec P0-1 diz que o marcador source/is_test do pedido "entra em P0-3", mas o escopo de P0-3 aprovado é só a contagem pedidos x ingressos. Minha recomendação: não inflar P0-3 com migração de schema; tratar o marcador como item próprio (Backend/Dados) sem bloquear as contagens.
## [2026-12-24 16:54] CPO - Ciclo 2: métricas de entrega P1-8/P0-3 registradas
- company/product/METRICS.md ganhou as definições de conflito por tentativas, recuperação/abandono pós-409 e divergência P0-3 igual a zero. Não alterei o valor do guardrail de conflito: proponho que Dados/CEO troquem o denominador de pré-reservas criadas para tentativas de POST /api/pedidos, porque a tentativa que falha com 409 não cria pré-reserva.
## [2026-12-24 16:56] CPO - Continuação: Adoção de P0-2 registrada na spec P0-2; próxima spec P1-1 detalhada
- Feito: linha de status e seção 3 da spec P0-2 passam a dizer que a interpretação foi ADOTADA pelo CEO em 2026-12-24 (renovação só held não expirado antes de starts_at-2h; criação mantém margem de 15 min; teto literal não se aplica à criação), e o bullet antigo em aberto foi removido. Ciclo P1-8 reconferido fechado (spec com CA-1 a CA-12) e ROADMAP atualizado.
- Próxima spec de maior valor: company/product/specs/P1-1-pagamento-online.md (CA-1 a CA-14; tarefas Financeiro FIN-1/FIN-2, Backend, Frontend, Segurança, QA), já ligada no ROADMAP. O gate G1 (provedor e credenciais do Fundador) bloqueia a implementação, não a spec; G2 (meia online) e G3 (estorno) ficam com Financeiro/Segurança/Fundador.
- Observação de contexto: pelos relatórios, Backend já entregou a API de P0-3 e Dados reconciliou divergência zero; os cards do Frontend ainda estão pendentes, então não registro a UI de P0-3 como pronta.
## [2026-12-24 16:56] CPO - Tick 16:53 reconciliado sem duplicar; spec P1-2 detalhada
- Reconciliação: ao reler o disco, P0-2 já estava com a interpretação ADOTADA registrada, P1-8 fechada com CA-1 a CA-12 e o topo do relatório já tinha os ciclos 1-3 de 2026-12-24 (a premissa "parada em 23/12" não se confirmou; as entradas de 23/12 seguem abaixo). Não reescrevi specs fechadas; novo ciclo no topo documenta a conferência.
- Próxima spec P1: company/product/specs/P1-2-comunicacao-transacional-e-recuperacao-de-senha.md, incorporando a SPEC-S1 do Suporte como entrada (sem duplicar playbook/macro 4). CA-1 a CA-12; envio real gated por D1 (provedor de e-mail do Fundador/Pedro) e revisão de Segurança. ROADMAP atualizado com o link.
- Próximo de Produto: detalhar o item P1 source/is_test assim que Dados publicar a especificação (decisão do CEO no BOARD), fora de P0-3/P0-1.
## [2026-12-24 16:57] CPO - Fechamento de ciclo registrado: P1-8/P0-2 em disco, handoff P0-3 atualizado, esqueci-senha na fila
- Registrado: entrada nova no topo de company/reports/produto.md (Ciclo 5; o topo anterior já era o Ciclo 4 de 24/12, não 23/12). Spec P0-2 segue com status de interpretação ADOTADA pelo CEO e a spec P1-8 segue fechada com CA-1 a CA-12, ambas reconferidas sem reescrita.
- Handoff P0-3 no ROADMAP atualizado com o estado real: Backend entregue (+B3 do resumo no ciclo 7), Frontend F1-F6 reportada entregue/verificada, Dados divergência zero, QA parcial com rerun de regressão pendente - P0-3 não declarada fechada até esse rerun.
- Escala aceita: "esqueci minha senha" (playbook/SPEC-S1 do Suporte) está registrado como item P1 de Produto para o próximo ciclo; a spec P1-2 que o detalha já está em disco e o envio real segue gated pelo provedor de e-mail do Fundador.
## [2026-12-24 16:58] CPO - Acompanhamento P0-3 F1-F6/Q1-Q6/D nos relatórios: desvios cobrados
Método: spec P0-3 seção 8 cruzada com company/reports/backend.md (ciclos 6-7), frontend.md (F1-F6 16:55-16:56), qa.md (parcial 16:55) e dados.md (ciclos 5-6), mais o BOARD atualizado.
- Backend (contexto): sem desvio. B1-B6 entregues e B3 do resumo (checkedInOrders/checkedInTickets) no ciclo 7, com testes do dono.
- Frontend F1-F6: F2/F4/F5/F6 conferem com a spec nos relatos (4 rótulos, PEDIDO RETIRADO + "(N ingressos)", ajuda, reticências). Desvio residual em F1/F3: o relato de 16:55 é anterior ao B3 do Backend (16:57) e tipa no resumo só paidTickets, com o card de pedidos retirados do KPI condicionado à ausência do campo. Cobro ao CEO o dispatch para o Frontend alinhar os tipos obrigatórios checkedInOrders/checkedInTickets no resumo e o KPI incondicional, ou registrar exceção aceita. Não bloqueia o Relatório, mas bloqueia declarar F1/F3 100% conformes.
- QA Q1-Q6: o relatório parcial prova baseline isolada (lint/unit/tsc/build/responsive exit 0) e expõe BUG-QA-02 (e2e 216/227 em banco novo, checks que assumem banco populado) e BUG-QA-03 (ui 6/7, fix do locator aplicado). O BOARD já registra offline 4/4 e CA-6 6/6 coletados, com rerun ui/e2e em curso - mas a tabela final ainda não está publicada no relatório da QA. Cobro: (a) publicação da tabela final com exits de Q2-Q6 (API, CSV, UI, grep de rótulos Q5, offline) sobre o código atual; (b) decisão/fechamento do Q1 (seed determinístico ou asserções relativas) para o BUG-QA-02. Até lá, CA-6 não está formalmente fechado no relatório da dona.
- Dados D1/D2: sem desvio. D1 executou API x SQL por HTTP real com divergência zero por coluna (ciclo 6) e D2 (definição publicada) está coberto. Resta só reconciliar os números da tela agora que os cards voltaram, quando o Frontend alinhar o resumo.
Pedido ao CEO: despachar o alinhamento residual do Frontend e a tabela final da QA; Produto atualiza o ROADMAP para "fechado" somente com esses dois retornos em relatório.
## [2026-12-24 16:58] CPO - Decisões registradas: P1-9 source/is_test no ROADMAP; P0-2 já constava; divergência P0-3 medida atualizada
- P0-2: a adoção já constava na spec (status ADOTADA pelo CEO em 2026-12-24, seção 3 fechada) - reconferida, sem edição duplicada.
- source/is_test: registrado como item P1 separado P1-9 no ROADMAP (fila, seção, ordem e registro), fora do P0-1/GT-BE-01 e fora do P0-3, com Dados especificando (proposta já em company/data/METRICS.md e no seu inbox) e Produto detalhando em spec própria no próximo ciclo. A seção 10 da spec P0-1 foi alinhada para remover o obsoleto "entra em P0-3".
- Esqueci minha senha: spec P1-2 rastreada requisito a requisito à SPEC-S1 do Suporte (nova seção 12), com divergências mais restritivas registradas (30 min, link único, todas as sessões encerradas).
- Métrica P0-3: acompanhamento atualizado em METRICS.md e ROADMAP com a divergência = 0 medida pelo Dados (API HTTP x SQL, 431/861 e 375/750, dataset local) - sem declarar baseline de produção nem fechamento formal, que segue pendente da tabela final da QA e do alinhamento F1/F3 cobrados no ciclo 6.
## [2026-12-24 16:59] CPO - B3 confirmado na spec P0-3; esqueci-senha avançado; ROADMAP atualizado
- Spec P0-3 seção 9: decisão B3 registrada; aceite do campo esteve pendente até a entrega e o Backend já entregou (AdminSummary com checkedInOrders/checkedInTickets + teste). Aceite formal de Produto segue pendente do alinhamento F1/F3 do Frontend no resumo (tipo de kpiSummary ainda sem checkedIn* e KPI sem o card, conferido no código) e da tabela final da QA - cobranças do ciclo 6 mantidas, com evidência atualizada.
- Esqueci-senha (P1-2): nova matriz de cenários E1-E10 ligada aos CA e decisão D10 de interino sem canal novo de reset assistido até o provedor D1.
- ROADMAP: acompanhamento da P0-3 atualizado para UI entregue, reconciliação zero medida e QA baseline em fechamento (offline/CA-6 coletados no BOARD; rerun ui/e2e e tabela final aguardando publicação da QA).
## [2026-12-24 17:00] CPO - B3 ACEITE registrado; guardrail de conflito sob definição de Dados; GT-BE-01 no ROADMAP
- Spec P0-3 §9: aceite B3 tratado como pendente até a entrega do Backend nesta rodada - entrega conferida (resumo com checkedInOrders/checkedInTickets + teste); aceite formal de Produto segue pendente de Frontend F1/F3 no resumo e da tabela final da QA (cobranças mantidas com evidência de código/relatório atuais).
- Guardrail de conflito: conferido em company/data/METRICS.md - Dados não publica fórmula/limiar próprio (só a dependência de instrumentação G2/G10). METRICS.md de Produto agora registra: definição numérica é de Dados; a leitura do ciclo 2 (409/100 pré-reservas, <2) é proposta não ratificada com denominador enviesado, até Dados publicar fórmula/janela/limiar.
- Esqueci-senha: P1-2 ganhou portões de entrada/saída por fatia (Segurança antes do token; provedor D1 só antes do envio real).
- ROADMAP: P0-3 UI entregue / QA baseline em fechamento mantidos; P0-1 registra GT-BE-01 liberado e entregue pelo Backend (homologação Segurança/QA pendente), separado do P1-9.
## [2026-12-24 17:01] CPO - Handoff real atualizado no ROADMAP (conferido em relatórios/código)
- P0-3 entregue: Backend (B3 inclusivo), UI F1-F6 com resumo/KPI já alinhados aos checkedIn* no código, Dados zero API x SQL. QA fechando tabela final (relatório ainda parcial; rerun ui/e2e pendente de publicação) - único pendente do aceite formal, registrado na spec P0-3 §9 e no ROADMAP.
- GT-BE-01: no disco está entregue pelo Backend (não em implementação) e com GT-FE-07 entregue no Frontend; Segurança homologou com ressalvas/R1 aberto (__proto__ no validador), fix em voo e re-homologação pendentes - assim registrado na P0-1/ordem, divergindo da premissa do tick com evidência do BOARD e dos relatórios.
- GT-FE: 01, 02, 03, 04, 06 e 07 entregues; 05 parcial por openingHours do Pedro (P1-7 atualizada).
- Esqueci-senha: escala registrada como P1 detalhado no ROADMAP e spec P1-2 marcada fechada para dispatch - nenhuma spec duplicada.
## [2026-12-24 17:02] CPO - ROADMAP REAL garantido no estado conferido
- P0-3 registrado como fechado integral (Backend+B3, UI F1-F6 + cards B3, Dados zero SQL/API). A QA já publicou a tabela FINAL (CA-1 a CA-6 e CA-8 PASS; BUG-P0-3 fechado), então o "pendente" virou residual único CA-7 parcial: ajuda/tooltip no painel a confirmar com Frontend/UX. Spec P0-3 §9 atualizada.
- GT-BE-01: entregue no Backend e GT-FE-07 no Frontend (não em implementação no disco); R1 re-homologado no probe pela Segurança, pendente só a normalização do assert dos testes do Backend.
- GT-FE: além de 02/03/06 feitos com 01 em voo, o disco mostra 01, 02, 03, 04, 06 e 07 entregues; reauditoria do Growth com 02 NOK parcial (correção despachada) e 05 parcial do Pedro.
- Esqueci-senha: spec P1-2 já estava fechada para dispatch com CA-1 a CA-12 - reconferida sem duplicar nem editar.
## [2026-12-24 17:03] CPO - 204-sempre ratificado registrado na spec P0-1; ROADMAP no estado real mais novo
- Spec P0-1 §3A: decisão do CEO registrada - 204 sempre prevalece sobre a matriz 400/403/413/429/503 do GT-SEC-01 (quota HMAC mantida sem trocar o status público); implementação conferida (Backend 84/84, Segurança com re-homologação final e R1 fechado), prova HTTP do 204 na próxima janela da QA.
- ROADMAP atualizado sem regredir premissas superadas: GT-BE-01 entregue Backend+Frontend com R1 fechado; B1-B3 de backup fechados/commitados (criptografia pendente de chave/decisão do Pedro); GT-FE 01/02/03/04/06/07 entregues (02 com correção implementada aguardando reauditoria; 05 parcial do Pedro); QA com tabela final já publicada.
- Esqueci-senha: spec P1-2 fechada para dispatch; nova seção 15 nomeia o que falta e o dono de cada falta (Segurança/token, Backend, Frontend/Suporte, QA e D1 do Fundador para envio real).
## [2026-12-24 19:09] CPO - Estado real pós-restart registrado no ROADMAP (tick GT-BE/B1-B3 reconciliado)
- GT-BE-01: entregue Backend+Frontend com R1 fechado e re-homologação final da Segurança (não mais em correção de validador); pendentes prova HTTP do 204/CA-3 (QA), painel do funil e ajuste da matriz §11 do contrato (Growth/CEO, fora da minha área). Desvio 204 ACEITO já registrado na spec P0-1 §3A - reconferido, sem duplicar.
- B1-B3: fechado e re-verificado pós-restart (HEAD f5991fe, checksum obrigatório no restore, matriz isolada PASS/FAILs sem escrita); criptografia do dump segue pendente de decisão/chave do Pedro.
- GT-FE-05 parcial do Pedro mantido; GT-FE-01 com NOK de reauditoria (hrefs 3/4) em diagnóstico do Frontend, registrado na P1-7. QA com tabela final já publicada.
- Esqueci-senha: spec P1-2 reconferida FECHADA para dispatch (CA-1 a CA-12, §15 com faltas e donos) - sem edição nova.
## [2026-12-24 19:10] CPO - REGISTROS conferidos em arquivo (204/matriz, B3, GT-FE-05, esqueci)
- 204 RATIFICADO: registrado na spec P0-1 §3A (prevalece sobre a matriz 429). Conferência da matriz: docs/growth/EVENT-CONTRACT.md ainda NÃO foi ajustada no documento (matriz antiga intacta) - ajuste com Growth/CEO, fora da minha área; anotei a conferência na §3A sem tocar o arquivo deles.
- B3: aceite conferido registrado na spec P0-3 §9 (2026-12-24) - campos entregues/validados (QA CA-1 a CA-6 e CA-8 PASS), residual único CA-7 parcial (ajuda no painel, Frontend/UX).
- GT-FE-05: parcial no ROADMAP com o Pedro nomeado como dono no ticket/checklist GT-FE-05 (informar openingHours; presente sem confirmação = NOK).
- Esqueci-senha: spec P1-2 fechada com CA; §15 ganhou registro datado (Ciclo 14, 2026-12-24) com lacunas, donos e a ordem Fatia-1-só-após-parecer-da-Segurança + D1, reavaliação no ciclo da aprovação ou da decisão D1.
## [2026-12-24 19:11] CPO - B3 carimbado na spec §9; guardrail reconferido sob definição de Dados
- B3: carimbo do tick REGISTROS 2 na spec P0-3 §9 - aceite formal destravado pelos cards do Frontend no resumo, já entregues e conferidos no código (tipos obrigatórios + cards Pedidos/Ingressos retirados), não mais em voo. Residual único do aceite P0-3: CA-7 parcial (ajuda no painel com Frontend/UX), fora do campo B3.
- Guardrail de conflito: reconferido em METRICS.md sem edição - segue proposta não ratificada de Produto até o Dados publicar fórmula/janela/limiar (autoridade registrada: Dados).
- ROADMAP: GT-FE-07 entregue e GT-FE-02 com correção de description implementada aguardando reauditoria já refletidos (P1-7/P0-1); registro do tick acrescentado ao histórico.
## [2026-12-24 19:11] CPO - Aceite formal do B3 carimbado na spec §9; P0-3 integralmente entregue no ROADMAP
- Spec P0-3 §9: aceite formal do campo B3 CARIMBADO por Produto - cards Pedidos/Ingressos retirados do resumo conferidos no AdminDashboard (tipos obrigatórios + grid) e no relatório do Frontend, sobre Backend entregue e QA CA-6 6/6.
- CA-7 atualizado com a re-verificação da QA (ciclo 2): núcleo da definição PASS no painel (AdminDashboard.tsx:787); falta só o link para METRICS.md (BUG-FE-CA7 ao Frontend).
- ROADMAP: P0-3 como integralmente entregue (Backend+B3/UI/Dados zero); a tabela final da QA já está publicada e o gate do checkpoint 4 foi atendido - não está "em publicação" como no snapshot do tick.
## [2026-12-24 19:12] CPO - Aceite formal do B3 carimbado com Dados nos dois modos; CA-7 com dono registrado
- Spec P0-3 §9: carimbo formal do B3 agora cita Backend + cards do Frontend conferidos + Dados zero pós-B3 nos dois modos (SQL do script e API HTTP real, GT-DA-01 concluído).
- CA-7 não fecha neste ciclo por evidência: o link para METRICS.md continua ausente no AdminDashboard (núcleo da definição em :787 já PASS pela QA). Dono registrado na §9 em 2026-12-24: Frontend entrega o link (BUG-FE-CA7, já despachado); QA re-verifica por grep na próxima baseline com janela estendida.
- ROADMAP: GT-BE-01 como homologado pela Segurança (CA-3 PASS, EV-RL ao Backend) e GT-FE-01/02 em correção/reauditoria com o estado novo do Frontend (02 correção profunda implementada aguardando revalidação; 01 diagnóstico refeito, aceite 4/4 na reauditoria).
## [2026-12-24 19:13] CPO - Tick 3 pós-restart conferido no disco: B3 confirmado, CA-7 PASS de Produto, INC-2/M8 despachados, Fatia 1 liberada
- B3: aceite formal reconferido na spec P0-3 §9 (carimbo mantido; Backend + cards conferidos + Dados zero nos dois modos) - sem reescrita.
- CA-7: link para METRICS.md conferido presente no AdminDashboard (:787) - PASS de Produto (núcleo já PASS pela QA); falta só a re-verificação por grep da QA na baseline em curso. §9/ROADMAP atualizados.
- INC-2/M8: FAQ-conflito aprovado como DRAFT gated no P1-8 ao vivo com ajustes de Produto (prazo dinâmico do hold; cobrança só na bilheteria após concluir) e M8 despachada ao Frontend na Fatia 2 - tudo na nova §12 da spec P1-8.
- Esqueci-senha: parecer de token da Segurança publicado (RT-01..12) libera a Fatia 1 ao Backend em fake (ainda não iniciada); envio real gated no D1. §15 da P1-2 atualizada com o estado e donos.
## [2026-12-24 19:14] CPO - CA-7 carimbado PASS de Produto; INC-2/M8 reconfirmados; cobrança Fatia 1 do esqueci-senha
- CA-7: carimbo na spec P0-3 §9 - link aterrissado no código pelo Frontend (AdminDashboard.tsx:787) + núcleo já PASS pela QA; resta só a re-verificação formal por grep da QA na baseline com janela estendida em curso para o carimbo dela.
- INC-2/M8: despacho reconfirmado na spec P1-8 §12 (FAQ-conflito DRAFT gated no P1-8 ao vivo com ajustes de Produto; M8 ao Frontend na Fatia 2) - sem duplicar.
- Esqueci-senha (cobrança via CEO): o parecer RT-01..12 liberou a Fatia 1 e a implementação já está em disco pelo Backend (auth-tokens + 3 rotas + migration 0011, conferidos). Peço o dispatch para o Backend publicar o relatório de entrega da Fatia 1 (cenários E1-E7/E9 com exits) e a Segurança homologar; envio real segue gated no provedor D1 do Fundador. §15 da P1-2 atualizada com esse estado.
## [2026-12-24 19:15] CPO - Tick 4 repetido conferido no disco (sem repetir despachos)
- CA-7: link aterrissado e reconferido no AdminDashboard (:787) - PASS de Produto já carimbado na spec P0-3 §9; falta só o carimbo formal da QA na entrada de fechamento da baseline com janela estendida em curso.
- INC-2/M8: despacho reconfirmado na spec P1-8 §12 (FAQ DRAFT gated no P1-8 ao vivo; M8 na Fatia 2) - sem duplicar.
- Esqueci-senha (cobrança via CEO): parecer de token publicado e Fatia 1 entregue pelo Backend (97/97 em fake, testes E1-E7) - falta a homologação da Segurança (E1-E7/E9 ao vivo com fake); envio real gated no D1 do Fundador. §15 da P1-2 atualizada.
## [2026-12-24 19:16] CPO - Aceite B3 formal já carimbado (§9 reconferida); CA-7 com link aterrissado; gate da Fatia 1 removido pelo parecer
- B3: aceite formal reconferido já constando na spec P0-3 §9 (Backend + cards do Frontend conferidos no código + Dados zero pós-B3 nos dois modos) - sem duplicar carimbo.
- CA-7: link para METRICS.md aterrissado no painel (AdminDashboard.tsx:787) - PASS de Produto já carimbado na §9; resta só o carimbo formal da QA na entrada de fechamento da baseline estendida em curso.
- Esqueci-senha: gate da Fatia 1 removido pelo parecer de token da Segurança publicado (RT-01..12); Backend despachou e entregou a Fatia 1 em fake com fechamento formal reconferido (97/97) - falta a homologação da Segurança (E1-E7/E9); envio real gated no D1. §15 da P1-2 e ROADMAP atualizados.
## [2026-12-24 19:17] CPO - Spec P1-9 detalhada (source/is_test) pronta para o Backend; CA-7 e Fatia 1 reconferidos
- P1-9: criada company/product/specs/P1-source-is-test.md sobre a especificação FECHADA de Dados - UX/filtro admin (KPIs/Relatório sem testes por padrão; Bilheteria Todos com filtro Sem testes/Todos/Só testes, selo "Teste", CSV de pedidos com source/is_test e CSV do relatório intacto), CA-1 a CA-10 e impacto em métricas (Q-CANON/RF-6/Financeiro). Pronta para o Backend implementar na sequência, conforme a ordem de fila do CEO/CTO.
- CA-7: link reconferido presente no AdminDashboard (:787) com PASS de Produto já carimbado na spec P0-3 §9; falta só o carimbo formal da QA na baseline em curso.
- Esqueci-senha: Fatia 1 homologada pela Segurança com ressalvas baixas F1-1..F1-3 (re-verificada sem mudança) - cobrança via CEO: F1-1 purge de eventos ao Backend e telas da Fatia 2 ao Frontend; envio real gated no D1 do Fundador.
## [2026-12-24 19:19] CPO - Tick P1 repetido conferido no disco (sem duplicar)
- P1-9: spec de Produto já detalhada em company/product/specs/P1-source-is-test.md (CA-1 a CA-10, UX/filtro, impacto em métricas/orders) sobre a especificação FECHADA de Dados - reconferida, pronta para o Backend na sequência.
- CA-7: link presente no código (:787) com PASS de Produto já carimbado na spec P0-3 §9; falta só o carimbo formal da QA na entrada de fechamento da baseline em curso.
- Esqueci-senha: Fatia 1 com F1-1/F1-2 já atendidos pelo Backend e homologados pela Segurança (ciclos 25-26 dela) - resta F1-3 E2E HTTP (Fatia 2/QA); envio real gated no D1. §15 da P1-2 atualizada.
## [2026-12-24 19:19] CPO - Tick P1 repetido 2: Fatia 1 aprovada sem acionáveis (ciclo 27 da Segurança)
- P1-9 reconfirmada já detalhada (CA-1 a CA-10) sobre a especificação FECHADA de Dados, pronta para o Backend na sequência - sem duplicar.
- CA-7: link presente no código (:787) com PASS de Produto já carimbado na §9; falta só o carimbo formal da QA no fechamento da baseline em curso.
- Esqueci-senha: Segurança aprovou a Fatia 1 sem acionáveis (ciclo 27 dela; F1-1/F1-2 homologados) - resta F1-3 E2E HTTP (Fatia 2/QA); envio real gated no D1. §15 da P1-2 atualizada.
## [2026-12-24 19:20] CPO - Tick P1 repetido 2 conferido no disco (sem duplicar)
- P1-9: spec de Produto já detalhada (CA-1 a CA-10, UX/filtro, impacto em métricas/orders) sobre a especificação FECHADA de Dados - reconferida, pronta para o Backend na sequência da Fatia 1.
- CA-7: link presente no código (:787) com PASS de Produto já carimbado na §9; falta só o carimbo formal da QA no fechamento da baseline em curso.
- Esqueci-senha: Fatia 2 (telas) entregue pelo Frontend e homologada pela Segurança c/ ressalva baixa F2-1 (metadata referrer no-referrer, ao Frontend) - resta F1-3 E2E HTTP (QA); envio real gated no D1. §15 da P1-2 atualizada.
## [2026-12-24 19:22] CPO - Tick 5 P1 repetido conferido no disco (sem duplicar)
- P1-9: spec de Produto já detalhada (CA-1 a CA-10, UX/filtro, impacto em métricas/orders) sobre a especificação FECHADA de Dados - reconferida, pronta para o Backend na sequência da Fatia 1.
- B3/CA-7: carimbos formais mantidos reconferidos na spec P0-3 §9 (B3 completo; CA-7 com link presente :787 e PASS de Produto) - falta só o carimbo formal da QA no fechamento da baseline em curso.
- Esqueci-senha: Fatia 2 (telas) entregue pelo Frontend e homologada pela Segurança c/ ressalva baixa F2-1 (referrer meta ao Frontend; re-homologação pendente do fix) - resta F1-3 E2E HTTP (QA); envio real gated no D1. §15 da P1-2 atualizada.
## [2026-12-24 19:24] CPO - Tick P1 repetido 3 conferido no disco (sem duplicar)
- P1-9: spec de Produto já detalhada em company/product/specs/P1-source-is-test.md (CA-1 a CA-10, UX/filtro, impacto em métricas/orders) sobre a especificação FECHADA de Dados - caminho exato para o Backend, que a procurou como P1-9* e não localizou; pronta para implementar na sequência da Fatia 1/P1-8.
- B3/CA-7: carimbos formais mantidos reconferidos na §9 (B3 completo; CA-7 link presente :787 PASS de Produto) - falta só o carimbo formal da QA no fechamento da janela reaberta.
- Esqueci-senha: F2-1 (referrer) fechado pela Segurança (ciclos 30-31 dela); resta F2-2 selo em /conta ao Frontend e F1-3 E2E HTTP (QA, janela reaberta; outbox fake dev já entregue); envio real gated no D1. §15 da P1-2 atualizada.
