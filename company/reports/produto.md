# Relatórios - Head de Produto (CPO)

## [2026-12-24 16:56] Ciclo 3 (continuação CEO) - Adoção de P0-2 registrada na spec, ciclo P1-8 fechado, próxima spec P1-1 detalhada
- Feito: na spec P0-2, a linha de status agora registra a interpretação ADOTADA pelo CEO em 2026-12-24 (renovação só com pedido held não expirado e antes de starts_at-2h; criação mantém margem de 15 min) e o bullet "Se a intenção foi o teto literal... O CEO decide" foi substituído por "Decisão fechada" (teto literal não se aplica à criação). O ciclo da P1-8 foi reconferido fechado: spec com fluxo de recuperação, taxonomia e CA-1 a CA-12, sem alteração necessária. Atualizei o ROADMAP (P1-1 com link da spec nova, Financeiro nas áreas e registro de priorização). Como próxima spec de maior valor da ordem de ataque, detalhei a P1-1 (pagamento online) com gates G1 provedor (Fundador/CEO), G2 meia online e G3 estorno, tarefas FIN/B/F/Segurança/QA e CA-1 a CA-14.
- Evidência: verificação por leitura pós-escrita - P0-2: adoptedStatus=true, regra held/starts_at-2h presente, bullet antigo ausente; P1-8: 120 linhas, CA-1..CA-12 únicos; P1-1: 122 linhas, CA-1..CA-14 únicos, G1/FIN-1 presentes; ROADMAP: 203 linhas com link P1-1 e registro da continuação. Base da P1-1 lida antes: migration 0001:19-20 (status/method só counter), booking.ts:577 counter, settleOrder 925-990, CheckoutForm.tsx:154,158, grep de dependências de pagamento no package.json sem match. Contexto de pares relido: Backend entregou a API de P0-3 e Dados reconciliou divergência zero (relatórios deles em 2026-12-24 16:54); cards do Frontend seguem pendentes - não afirmo a UI de P0-3 como pronta. Nenhum código editado.
- Arquivos: company/product/specs/P0-2-janela-de-pre-reserva.md; company/product/specs/P1-1-pagamento-online.md (novo); company/product/ROADMAP.md; company/inbox/ceo/produto.md; company/reports/produto.md.
- Bloqueio: G1 (escolha de provedor e credenciais pelo Fundador/CEO) bloqueia só a implementação da P1-1, não a spec; G2/G3 dependem de Financeiro/Segurança/Fundador. Nenhum bloqueio para este ciclo de Produto.
- Próximo: acompanhar a FIN-1 do Financeiro e a decisão G1; sem destravar G1, auditar a prontidão da P1-2 em coordenação com Suporte/Segurança (sem duplicar a spec de esqueci-senha da cadeira nova) e reler relatórios quando as fatias de P0-1/P0-2/P1-8 forem despachadas.

## [2026-12-24 16:54] Ciclo 2 - Métricas de entrega de P1-8/P0-3 e consistência P0-1 x P0-3
- Feito: acrescentei a seção "Métricas de entrega das specs P1-8 e P0-3" em company/product/METRICS.md: conflito por tentativas de POST /api/pedidos, recuperação e abandono pós-409 na mesma sessão de checkout, tempo mediano de recuperação como diagnóstico e divergência de relatório P0-3 igual a zero. Registrei que o guardrail atual de conflito (< 2 por 100 pré-reservas) tem denominador enviesado e propus a troca para tentativas, sem alterar o valor unilateralmente (definição numérica é de Dados/CEO). A divergência do marcador source/is_test entre P0-1 seção 10 e o escopo de P0-3 segue como decisão registrada no inbox do ciclo 1, com recomendação de item próprio separado.
- Evidência: leitura pós-escrita do METRICS.md confirmou a seção nova e as definições (marcadores presentes, 53 linhas). Nenhum código tocado.
- Arquivos: company/product/METRICS.md; company/inbox/ceo/produto.md; company/reports/produto.md.
- Bloqueio: nenhum neste ciclo. Pendentes de terceiros: decisão do CEO sobre o marcador source/is_test; alinhamento de Dados sobre o denominador do guardrail.
- Próximo: reler os relatórios de Backend/Frontend/QA/Dados deste ciclo e realinhar as tarefas de Produto se algum contrato travado divergir; se nada divergir, auditar a fila P1 seguinte por prontidão de spec.

## [2026-12-24 16:54] Ciclo 1 - Spec P1-8 detalhada, P0-3 quebrada em tarefas, ROADMAP atualizado
- Feito: (a) criei a spec P1-8 de recuperação de conflito no checkout com decisões D1-D8, taxonomia de erros, tarefas B/F/X/Q e CA-1 a CA-12; (b) acrescentei a seção 8 à spec P0-3 com contrato travado e tarefas Backend B1-B6, Frontend F1-F6, QA Q1-Q6 e Dados D1-D2 ligadas aos CA-1 a CA-8; (c) atualizei ROADMAP.md (P0-3 na fila e no corpo, P0-2 com a interpretação adotada pelo CEO, P1-8 resumida com link, ordem de ataque e registro de priorização). Alinhei na spec P0-2 o título da seção 3 e o item aberto à decisão do BOARD.
- Evidência: script de leitura pós-escrita sobre os 3 arquivos - ROADMAP 202 linhas com marcadores P0-3, starts_at-2h e link P1-8 = true; P1-8 com 120 linhas e CA-1..CA-12 únicos presentes; P0-3 com seções 1-8 em ordem e B1/B4/F4/Q6/D1 presentes. Base de código lida antes: CheckoutForm.tsx:46,83-99; SeatPicker.tsx:27-40; TicketChooser.tsx:37-52,116-120; booking.ts:477-532,540; errors.ts/security.ts sem details. Nenhum arquivo de código editado.
- Arquivos: company/product/specs/P1-8-recuperacao-de-conflito-no-checkout.md (novo); company/product/specs/P0-3-pedidos-x-ingressos.md; company/product/specs/P0-2-janela-de-pre-reserva.md; company/product/ROADMAP.md; company/inbox/ceo/produto.md; company/reports/produto.md.
- Bloqueio: nenhum para o ciclo 1. Decisões para CEO/CTO no inbox: formato de details no erro 409 da P1-8 e regra D5 de idempotência; e a divergência P0-1 seção 10 (marcador source/is_test "entra em P0-3") contra o escopo atual de P0-3, que não o inclui.
- Próximo: ciclo 2 - métricas de entrega de P1-8 e P0-3 em company/product/METRICS.md e revisão de consistência P0-1 x P0-3 sobre esse marcador.

## [2026-12-23 19:16] Ciclo 3 - Spec P0-2 (janela de hold + renovação) pronta para aprovação do CEO
- Feito: li a evidência do CTO (expiração preguiçosa, sem gateway) e escrevi a spec P0-2 com duas opções de política (A recomendada: 120 min padrão, teto 15 min antes do início, até 2 renovações), critérios CA-1..CA-10, fatiamento e textos dinâmicos.
- Evidência: `HOLD_MINUTES = 15` fixo e `expires_at` no INSERT (`lib/server/booking.ts`); não há endpoint de renovação; pedido expirado não pode ser pago.
- Arquivos: company/product/specs/P0-2-janela-de-pre-reserva.md; company/product/ROADMAP.md ajustado; company/reports/produto.md.
- Bloqueio: decisão do CEO sobre a janela padrão (Opção A ou B) e o limite de renovações.
- Próximo: spec de P1-8 (recuperação de conflito no checkout) e revisão do P1-4 com o skip link já entregue pelo Frontend.
- Incidente: entrada do ceo.md perdida por escrita concorrente (UX 19:18); reenviada após verificação; evidência para a proposta do CTO de inbox por funcionário.

## [2026-12-23 19:15] Ciclo 2 - Spec P0-1 (funil de reserva) pronta para Backend/Frontend/QA
- Feito: li o relatório do CTO e a visão de arquitetura; escrevi a spec P0-1 com taxonomia fechada de eventos, identidade anônima, painel, critérios de aceite CA-1..CA-9, fatiamento em 4 ciclos e decisões abertas de Segurança.
- Evidência: OVERVIEW.md do CTO confirma observabilidade mínima e ausência de instrumentação; a spec exige reconciliação >= 99% com pedidos pagos e auditoria de PII.
- Arquivos: company/product/specs/P0-1-funil-de-reserva.md, company/reports/produto.md.
- Bloqueio: nenhum para a fatia A; visitor_id e retenção final ficam com Segurança.
- Próximo: spec de P0-2 (janela de hold configurável + renovação) e revisão do roadmap com os novos relatórios.

## [2026-12-23 19:10] Ciclo 1 - Contexto lido, jornadas mapeadas, roadmap P0-P2 e métricas
- Feito: li CHARTER/ORG/BOARD e inbox; estudei README, docs, rotas de app/, componentes, lib/ e migrações; mapeei as jornadas cliente, conta, operação e plataforma; priorizei 15 itens em P0-P2; defini a métrica-norte e 3 de apoio.
- Evidência: nenhuma instrumentação de produto (grep sem analytics/vitals); hold fixo de 15 min e sem renovação (`lib/server/booking.ts`); preço fixo R$ 40/20 no código e `CHECK price_cents IN (2000,4000)` (`database/migrations/0001_commerce_schema.sql`); redefinição de senha só pelo admin; sem provedor de e-mail, QR ou ingresso digital.
- Arquivos: company/product/ROADMAP.md, company/product/METRICS.md, company/reports/produto.md, company/inbox/ceo.md.
- Bloqueio: nenhum. Decisões pendentes para o CEO/fundador: provedor de e-mail e de pagamento.
- Próximo: spec de P0-1 (eventos do funil + painel) pronta para Backend/QA e spec de P0-2 (janela de hold + renovação).