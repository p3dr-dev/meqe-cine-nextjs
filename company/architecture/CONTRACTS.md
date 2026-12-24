# CONTRATOS de interface entre áreas

> Autor: CTO · 2026-12-23 19:35 (-03:00) · Status: propostos (o dono implementa, o CTO aprova mudanças) · Revisado 2026-12-24 (CTO ciclo 1): health pendente, métricas em implementação (P0-3), api-types ainda inexistente
> Regra: qualquer mudança de shape abaixo quebra consumidores. Avise no seu relatório e peça revisão do CTO.

## A. Health check - GET /api/health (DevOps/SRE <-> Backend)

**Pedido:** DevOps precisa de um endpoint leve para monitoramento. **Proposto (NÃO implementado até 24/12/2026 — verificado: `app/api/health/route.ts` inexistente):**

- Sem autenticação, `Cache-Control: no-store`, sem dados pessoais, sem detalhes internos.
- Sucesso: `200` `{ "status": "ok", "db": "ok", "time": "<ISO-8601>" }`
- Banco indisponível: `503` `{ "status": "degraded", "db": "down", "time": "<ISO-8601>" }`
- Implementação: `SELECT 1` no pool com timeout curto; nunca expor URL do banco, versão ou stack.
- Consumidor previsto: `scripts/ops-status.mjs` (DevOps) — hoje NÃO consome este endpoint: usa TCP 54328/3000 + HTTP GET / (verificado 24/12).
- Dono da implementação: Backend. Prazo sugerido: próximo ciclo (pendente desde 23/12).

## B. Métricas financeiras - fonte única (Dados <-> Backend)

**Contexto:** a auditoria de Dados (19:15) mostrou unidades divergentes: 431 pedidos pagos = 861 ingressos; relatório de retirada mostra 375 (pedidos com check-in) quando os ingressos retirados são 750; o CSV esconde 3 pedidos e R$ 180,00. **Proposto:**

1. Toda métrica declara **unidade** (pedidos ou ingressos), **fuso** (America/Sao_Paulo para dia) e **janela** (campo de data usado: `paid_at`, `checked_in_at`, `starts_at`).
2. Painel, CSV e relatório usam a MESMA função de janela (`spDayStart`/`spNextDayStart`) e a mesma query canônica.
3. Não duplicar fórmulas em componentes; o cálculo vive em `lib/server/booking.ts` (ou módulo dedicado aprovado) e `lib/shared/kpi.ts`. (Estado 24/12: `booking.ts` importa `spDayStart`/`spNextDayStart` de `lib/shared/day-range.ts` e usa janelas `paid_at`/`checked_in_at`/`starts_at`; contagens puras em `lib/shared/order-counts.ts`/`kpi.ts` — P0-3 em implementação, Backend primeiro.)
4. Rótulo explícito na UI quando for contagem de pedidos (ex.: "pedidos pagos") vs ingressos (ex.: "ingressos").

## C. Convenções da API HTTP (Backend)

- Sucesso: JSON em camelCase; erros: `{ "error": "CODE_MAIUSCULO", "message": "Texto em pt-BR" }` com status adequado (400/401/403/404/409/410/413/429/503).
- Todas as respostas `Cache-Control: no-store`; corpo JSON com limite; rotas mutantes exigem same-origin.
- Admin: `requireAdmin` sempre; público: nunca retornar comprador completo (nome completo é o máximo já aceito hoje).
- Novas rotas entram no e2e e no relatório com shape documentado.
- Revalidação CTO 24/12/2026: 29 rotas `route.ts`; 100% das mutantes com `assertSameOrigin`; 100% das `/api/admin/*` (incl. GETs) com `requireAdmin`/`verifyAdminToken`.

## D. Tipos compartilhados (Frontend <-> Backend)

**Proposto (ainda inexistente em 24/12/2026 — verificado):** `lib/shared/api-types.ts` como fonte dos shapes de request/response consumidos por componentes e rotas. Dono: Backend; revisor: Frontend + CTO. Até existir, o contrato é este documento + e2e.
