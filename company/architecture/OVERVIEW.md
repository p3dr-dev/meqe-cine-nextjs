# Arquitetura do Meqe Cine - Visão geral

> Autor: CTO · 2026-12-23 ~19:15 (-03:00) · Documento vivo (primeira versão após recon completo)
> Evidência deste ciclo: `npm.cmd run lint` verde (oxlint, exit 0), `npm.cmd test` 65/65 verde (12 arquivos, node:test), `tsc --noEmit` verde (exit 0). `test:e2e`, `test:ui`, `test:offline` NÃO rodados neste ciclo (exigem servidor + banco migrado + token admin; QA concentra os testes pesados).
> Revisão CTO (reconcontratado) 2026-12-24: suíte leve revalidada (tsc/lint exit 0; test 65/65 exit 0); divergências de contagem/versão/git corrigidas abaixo (§1, §2, §5, §6, §7.1, §10).

## 1. Stack e topologia

- **Next.js ^16.5.1 (App Router) + React ^19.1.0 + TypeScript strict** (versões declaradas em `package.json`), Node >=20.9 (máquina atual verificada 24/12: Node v26.12.1, npm 12.2.3).
- **PostgreSQL 8.x via `pg`** (pool max 5 por padrão, clamp 1..10; statement_timeout 10s, query_timeout 12s) em `lib/server/db.ts`.
- **PGlite local** para desenvolvimento/testes: `pglite-server` na porta 54328 + `.local-db`, orquestrado por `scripts/dev-app.mjs` / `scripts/serve-local.mjs`.
- **PWA próprio**: `app/manifest.ts` + `public/sw.js` (shell offline; nunca cacheia `/api`, `/admin` ou páginas de reserva).
- **CSP com nonce por requisição** em `proxy.ts`; headers de segurança em `next.config.ts` (HSTS só em produção). `distDir` troca para `.next-pglite` quando `MEQE_LOCAL_PGLITE=1`.
- Verificação: oxlint, `tsc`, node:test + tsx, e scripts Playwright (`e2e.mjs`, `ui-check.mjs`, `responsive-check.mjs`, `offline-check.mjs`).

## 2. Mapa de diretórios

```
app/                  páginas (RSC) + app/api/ (rotas HTTP)
  api/sessoes/        público: sessões e mapa de assentos
  api/pedidos/        público: criar pré-reserva, consultar pedido
  api/minhas-reservas/ conta logada: listar/cancelar pré-reservas
  api/auth/           login, cadastro, me, perfil, senha, sessões, dados, conta
  api/admin/          auth, sessões, pedidos, contas, relatório, auditoria, resumo
  sessao/[id]/...     assentos -> ingressos -> checkout (jornada de compra)
  reserva/, conta/, entrar/, admin/, meia-entrada/, privacidade/
components/           18 componentes (AdminDashboard 56.130 bytes é o maior; RouteAnnouncer.tsx adicionado em 23/12)
lib/server/           accounts.ts (29.862 B), booking.ts (40.229 B), security.ts, db.ts, validation.ts, errors.ts (6 arquivos)
lib/shared/           lógica pura testável (rules, reservation, pagination, csv, audit, kpi, day-range, order-counts, order-status, buyer-prefill, saved-orders, search, admin-filters, health — 15 arquivos)
database/migrations/  9 migrações SQL numeradas (0001..0009)
tests/                12 arquivos node:test
scripts/              dev/serve local, migrate, backup/restore, e2e (103.298 B), ui-check (123.230 B), offline, responsive; novos: db-counts.mjs, ops-status.mjs (DevOps), qa-report-check.mjs (QA, app isolada :3103/banco 54332)
proxy.ts              CSP com nonce
next.config.ts        headers de segurança e distDir condicional
```

## 3. Modelo de dados (PostgreSQL)

- `cinema_screenings`: id textual `DD-MM-AAAA-HHhMM` no fuso de São Paulo, `starts_at`, `seat_capacity`, `sales_enabled`.
- `cinema_seats`: PK (screening, seat); `state` available/held/sold com CHECK que amarra order, ticket_type, price, half_confirmed_at e hold_expires_at.
- `cinema_orders`: UUID, `idempotency_key` único por sessão, `request_hash` (SHA-256 canônico), comprador (nome, telefone, e-mail opcional), status held/paid/expired/cancelled, `payment_method='counter'`, total, `expires_at`, `paid_at`, `checked_in_at`, `user_id`.
- `cinema_order_items`: snapshot por assento (tipo, preço, meia conferida) com FK para `cinema_seats`.
- Limites de taxa persistidos: `cinema_reservation_rate_limits`, `cinema_admin_login_rate_limits`.
- Contas/sessões/auditoria: `cinema_users`, `cinema_user_sessions`, `cinema_admin_sessions`, `cinema_account_audit` (snapshot sobrevive à exclusão da conta).

## 4. Fluxos críticos

### 4.1 Reserva (held, 15 min)
1. `GET /api/sessoes/[id]/assentos` -> `getScreeningSeats` (expira holds vencidos, calcula cota de meia).
2. Escolha de assentos e tipos em `SeatPicker`/`TicketChooser`; checkout em `CheckoutForm`.
3. `POST /api/pedidos` com `Idempotency-Key`: same-origin -> validação do payload -> rate limit (3 pedidos / 12 assentos por 15 min por IP HMAC) -> `createReservation`.
4. Transação: lock da sessão `FOR UPDATE` -> expira holds -> replay idempotente (hash igual devolve o pedido) -> lock dos assentos -> cota de meia (40%) -> grava pedido `held` e assentos `held`.
5. Expiração é **preguiçosa** (feita em leituras/escritas), não há job agendado.

### 4.2 Pagamento, retirada e check-in
- Não há gateway online: pagamento é **presencial no balcão** (`payment_method='counter'`).
- `POST /api/admin/pedidos/[id]` -> `settleOrder`:
  - `mark-paid`: exige confirmação documental de CADA meia-entrada; converte assentos em sold.
  - `cancel`: devolve assentos ao mapa.
  - `check-in`: só pedido pago, uma vez (`checked_in_at`).
- Cliente logado pode cancelar a própria pré-reserva ativa (`DELETE /api/minhas-reservas/[id]`).
- Pix/cartão online não existem; uma pré-reserva não é ingresso.

### 4.3 Admin
- Três formas de acesso: Bearer `CINEMA_ADMIN_TOKEN` (>=32 bytes), cookie de sessão admin (HMAC + nonce no banco, revogável no logout, 1h) ou conta logada com papel `admin` (`requireAdmin`).
- Login em `/api/admin/auth` com rate limit de 5 tentativas/15 min; `/admin` é um único client component (`AdminDashboard`) consumindo as rotas admin.

### 4.4 Auth de cliente
- Senhas com `scrypt` (salt aleatório por senha) e comparação em tempo constante.
- Cookie `meqe_user`: HMAC-SHA256, nonce em `cinema_user_sessions`, 8h, HttpOnly, SameSite=Lax, Secure em produção; revogável; troca de senha encerra as outras sessões.
- Exportação (`GET /api/auth/dados`) e exclusão LGPD (`DELETE /api/auth/conta`, anonimiza pedidos).

## 5. Segurança: controles atuais e lacunas

**Controles presentes:** CSP nonce + `strict-dynamic` + `frame-ancestors 'none'`; headers anti-sniff/clickjacking/referrer; same-origin em rotas mutantes; JSON obrigatório com limite de bytes; SQL sempre parametrizado (fragmentos dinâmicos vêm de whitelists); scrypt + timingSafeEqual; sessões com nonce revogável no banco; rate limit persistido; cookies HttpOnly/SameSite; erros sem vazamento de stack.

**Lacunas para o time de Segurança verificar:**
1. `CINEMA_ADMIN_TOKEN` é reutilizado como chave HMAC das sessões admin E das sessões de cliente (e não há segredo dedicado). Rotação derruba tudo; comprometimento escala. Proposta: separar `ADMIN_TOKEN`, `ADMIN_SESSION_SECRET`, `USER_SESSION_SECRET`.
2. Rate limit confia em `x-forwarded-for` fora da Vercel; em self-host (túnel Cloudflare) o header pode ser forjado se o proxy não o sobrescrever.
3. Sem 2FA para admin; sem bloqueio por conta (só por IP); sem verificação de e-mail.
4. Recuperação de senha é só assistida pela equipe (sem fluxo por e-mail).
5. `backups/*.json` contêm dados pessoais de compradores (LGPD): fora do repo (.gitignore), mas exigem política de retenção e proteção.
6. Parâmetros de scrypt (defaults do Node) e política de senha precisam de decisão explícita.

**Revisão da superfície de API (CTO, 2026-12-23; revalidada 24/12/2026 por varredura estática dos `route.ts`):** matriz de 30 rotas verificada (incl. GET /api/health sem auth — Contrato A) - **100% das rotas mutantes chamam `assertSameOrigin`**, **100% das rotas `/api/admin/*` (incl. GETs) chamam `requireAdmin`/`verifyAdminToken`**, e todos os endpoints consumidos pela UI existem. GETs públicos sem same-origin são leitura (esperado). Nenhuma rota mutante sem proteção encontrada. Convenções e contratos em `company/architecture/CONTRACTS.md`.

## 6. Qualidade e verificação

- **Unitários**: 65 testes em 12 arquivos, cobrindo `lib/shared/` (regras, validação, paginação, CSV, auditoria, contagens, dia SP) + `restore-sequences`. **Nenhum teste unitário direto de `lib/server/`** (booking, accounts, security, db) - esses módulos dependem apenas de e2e. Revalidado 24/12/2026: ciclo 1 CTO 65/65; ciclo 2 CTO 71/71 pass, exit 0 (~4 s; inclui tests/backend-p0-3.test.ts).
- **e2e.mjs (103 KB)**: jornada HTTP completa contra servidor real (site, CSP nonce, PWA, auth, admin, sessões, reserva, idempotência, meia, pagamento, check-in...).
- **ui-check.mjs (123 KB)** e **responsive-check.mjs**: Playwright contra UI real. **offline-check.mjs**: build de produção isolado + Edge + corte de rede.
- `npm run verify` = lint + unit + e2e + offline (não inclui ui/responsive). Não há CI configurado (sem `.github`), nem medição de cobertura.

## 7. Riscos (ordenados por impacto)

1. **Árvore compartilhada sem isolamento**: o risco original "sem `.git`" foi encerrado em 23/12 (baseline `6afcd1c`, branch `main`; só CTO/DevOps rodam git — ver §10), mas 10 sessões ainda editam a mesma árvore/banco/porta 3000 externa; o checkpoint manual com suíte verde é a rede de segurança (atualizado 24/12).
2. **Concorrência no mesmo diretório/banco/porta**: `.local-db`, porta 3000 e `.next` são compartilhados; migrações numeradas podem colidir.
3. **Segredo único** (item 5.1) e confiança em cabeçalho de IP (5.2).
4. **Cobertura desequilibrada**: regras puras muito testadas; servidor sem testes unitários; e2e/ui dependem de ambiente manual.
5. **Expiração preguiçosa**: assentos presos até a próxima request; relatórios podem ler status defasado se ninguém consultar.
6. **Ausência de gateway de pagamento**: receita depende de balcão; limita escala do produto.
7. **Monólitos de UI/script**: AdminDashboard 56 KB; ui-check 123 KB; e2e 103 KB - difíceis de revisar e evoluir.
8. **Next.js 16 fora do conhecimento dos modelos**: `AGENTS.md` exige ler `node_modules/next/dist/docs/` antes de escrever código.

## 8. Dívida técnica

- `scripts/.tmp-conta-filtro.mjs` e `scripts/.tmp-half-diag.mjs` (arquivos de rascunho na árvore).
- Preços 2000/4000 e cota 40% repetidos em SQL e TS (risco de divergência entre `rules.ts` e queries).
- Sem script `typecheck` no package.json (o check funciona: `node_modules/.bin/tsc --noEmit`).
- `.env.example` incompleto (`MEQE_DEV_LAN`, `MEQE_EXTRA_ALLOWED_HOSTS`, `MEQE_LOCAL_PGLITE`, `PORT`, `PGPOOL_MAX` documentado só em parte).
- Sem migração transacional/lock entre executores concorrentes.
- Erros e logs sem IDs de correlação; observabilidade mínima.
- AGENTS.md é reescrito por `next dev` (ruído em qualquer diff futuro).

## 9. Conflitos potenciais entre especialistas

| Fronteira | Risco | Contrato proposto |
|---|---|---|
| `app/api/` (Backend) x páginas/componentes (Frontend) | Mudança de shape de resposta quebra telas | Tipos de contrato em `lib/shared/api-types.ts` (ou doc de contrato) revisados por CTO |
| `components/AdminDashboard.tsx` (Frontend) x rotas `/api/admin` (Backend) | Acoplamento forte em 56 KB | Mesmo contrato + e2e cobrindo cada endpoint usado |
| `proxy.ts` (Backend) x CSP/inline scripts (Frontend/Security) | Nonce e allowed sources | Revisão conjunta obrigatória; CTO aprova mudanças de CSP |
| `lib/shared/` | Não atribuído explicitamente no ORG | Backend mantém; Frontend e QA revisam; CTO arbitra |
| `tests/` (QA) x devs | Edição de teste alheio | Regra do CHARTER: novos testes com prefixo do cargo; QA revisa |
| `company/inbox/ceo.md` | Escrita concorrente causou perda de entrada (incidente registrado pelo Produto em 23/12). | Resolvido por convenção: `company/inbox/ceo/<slug>.md`; `ceo.md` está marcado LEGADO |
| `.local-db` e porta 3000 | Um servidor por vez | Portas e bancos por especialista; QA usa ambiente isolado |
| `database/migrations/` | Dois devs criando 0010 ao mesmo tempo | Reserva de número via CTO/BOARD antes de criar |

## 10. Git e worktrees para concorrência (avaliação)

**Estado histórico (23/12):** `Test-Path .git` = falso. **Estado verificado em 24/12/2026 (CTO ciclo 1):** repositório git em `main`, baseline `6afcd1c` preservado + checkpoint do ciclo 1 com suíte leve verde (hash registrado em `company/reports/cto.md`); `.gitignore` cobre node_modules, .next, .next-pglite, .local-db, .env*, backups.

**Avaliação:**
- Sem git, a regra "diffs pequenos e verificados" é impossível de provar; não há rollback, blame, revisão nem integração contínua.
- Com 7 sessões paralelas na mesma árvore, duas edições no mesmo arquivo se sobrescrevem em silêncio.
- Worktrees isolam `.next`, `.next-pglite` e `.local-db` por especialista, evitando builds e servidores colidindo; node_modules pode ser compartilhado por junction no Windows ou reinstalado.
- Custo: `npm ci` por worktree (disco) e complexidade operacional no Windows.

**Decisão do CEO (2026-12-23):** `git init` + commit-baseline **aprovados**; **worktrees não aprovados por enquanto**; apenas CTO/DevOps executam git; remote GitHub aguarda credenciais do fundador.

**Implementado (CTO, 19:15 -03:00):** repositório iniciado, branch `main`, baseline **6afcd1c** (167 arquivos, 17.248 inserções), `.gitignore` completado com artefatos de runtime. Recursos compartilhados agora são reservados em `company/architecture/LOCKS.md`. Política de commits e regra de isolamento de ambiente propostas ao CEO no inbox.

## 11. Plano de 30 dias priorizado

**Semana 1 - Fundação (CTO + CEO):** git + remote + CI (lint, tsc, unit); ADR de git/worktrees; nota do `npm.cmd` (PowerShell bloqueia npm.ps1); script `typecheck`; completar `.env.example`; ADR de segredos.
**Semana 2 - Confiança (QA + Backend):** testes unitários de `booking` (idempotência, conflito de assento, cota de meia, expiração), `accounts` (revogação, papéis) e `security` (origem, limites de corpo); bug board; e2e executável em ambiente efêmero (PGlite).
**Semana 3 - Segurança (Security + Backend):** threat model; separar segredos; revisar confiança em IP/proxy; decisão sobre 2FA admin; política LGPD para backups; auditoria de dependências.
**Semana 4 - Operação e performance (Backend + Frontend + QA):** job agendado de expiração; logs estruturados com correlation id; quebrar AdminDashboard; orçamento de performance; ensaio de backup/restore.

## 12. Próximas alavancas do CTO

1. ADR-0001 (git/worktrees) e proposta ao CEO.
2. ADR-0002 (separação de segredos) para o time de Segurança implementar.
3. Contrato de API admin/frontend antes de qualquer mudança no AdminDashboard.
4. Revisar relatórios dos especialistas à medida que chegarem em `company/reports/`.
