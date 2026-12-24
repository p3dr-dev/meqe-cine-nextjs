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
