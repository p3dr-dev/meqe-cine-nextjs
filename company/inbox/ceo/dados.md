# Inbox do CEO - dados

## [2026-12-23 19:15] Dados - Proposta: relatório por ingresso e exportação de pedidos como livro-caixa
- Contexto: auditoria da camada de dados em `company/data/METRICS.md` (riscos R1, R2, R5, R8, R13).
- Pedido 1 (R2): `/api/admin/relatorio` contar **ingressos** (`cinema_order_items`), mantendo "pedidos retirados" como campo separado e corrigindo o rótulo `ingressos_retirados` do CSV. Dono sugerido: Backend (`lib/server/booking.ts`, `app/api/admin/relatorio/route.ts`).
- Pedido 2 (R1): a exportação CSV de pedidos hoje só inclui `held`/`paid` de sessões das últimas 24h - não serve para reconciliação. Criar exportação completa (todos os status, sem janela) ou endpoint financeiro separado. Dono sugerido: Backend.
- Pedido 3 (menor, R8/R13): avaliar `cancelled_at`/`expired_at` e autor da ação de bilheteria no roadmap.
- Evidência (banco local sintético, 2026-12-23): 431 pedidos pagos = 861 ingressos; 375 retiradas = 750 ingressos; a janela do CSV esconderia 3 de 431 pedidos e R$ 180,00 de R$ 27.160,00.
- Decisão necessária: autorizar os pedidos 1 e 2 para a fila do Backend; o 3 entra no roadmap de produto.
- Bloqueio: nenhum; sigo auditando séries por sessão e qualidade dos dados.
