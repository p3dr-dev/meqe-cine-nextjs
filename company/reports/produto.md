# Relatórios - Head de Produto (CPO)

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