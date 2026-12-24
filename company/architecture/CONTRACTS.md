# CONTRATOS de interface entre áreas

> Autor: CTO · 2026-12-23 19:35 (-03:00) · Status: propostos (o dono implementa, o CTO aprova mudanças) · Revisado 2026-12-24 (CTO ciclo 1): health pendente, métricas em implementação (P0-3), api-types ainda inexistente
> Regra: qualquer mudança de shape abaixo quebra consumidores. Avise no seu relatório e peça revisão do CTO.

## A. Health check - GET /api/health (DevOps/SRE <-> Backend)

**Pedido:** DevOps precisa de um endpoint leve para monitoramento. **Implementado pelo Backend em 24/12/2026 (revisto pelo CTO no ciclo 2): rota `app/api/health/route.ts` + payload puro em `lib/shared/health.ts`:**

- Sem autenticação, `Cache-Control: no-store`, sem dados pessoais, sem detalhes internos.
- Sucesso: `200` `{ "status": "ok", "db": "ok", "time": "<ISO-8601>" }`
- Banco indisponível: `503` `{ "status": "degraded", "db": "down", "time": "<ISO-8601>" }`
- Implementação: `SELECT 1` no pool com timeout curto; nunca expor URL do banco, versão ou stack.
- Consumidor previsto: `scripts/ops-status.mjs` (DevOps) — ainda NÃO consome este endpoint: usa TCP 54328/3000 + HTTP GET /; apontar a sonda HTTP p/ GET /api/health é ação do DevOps (prova HTTP ao vivo pendente, app externo fora do ar).
- Dono da implementação: Backend (entregue 24/12; build:local EXIT=0 com rota dinamica; shapes 200/503 cobertos por teste unitario do payload).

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
- Revalidação CTO 24/12/2026: 30 rotas `route.ts` (incl. GET /api/health sem auth — Contrato A); 100% das mutantes com `assertSameOrigin`; 100% das `/api/admin/*` (incl. GETs) com `requireAdmin`/`verifyAdminToken`.

## D. Tipos compartilhados (Frontend <-> Backend)

**Proposto (ainda inexistente em 24/12/2026 — verificado):** `lib/shared/api-types.ts` como fonte dos shapes de request/response consumidos por componentes e rotas. Dono: Backend; revisor: Frontend + CTO. Até existir, o contrato é este documento + e2e.
