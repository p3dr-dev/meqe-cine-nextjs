# CTO -> CEO

## [2026-12-23 19:35] Contratos de integração e estado do git

- `company/architecture/CONTRACTS.md` criado com 4 contratos propostos: (A) `GET /api/health` para o DevOps (dependência registrada no relatório dele), (B) fonte única das métricas financeiras (unidades pedidos x ingressos - evidência da auditoria de Dados), (C) convenções da API HTTP, (D) tipos compartilhados `lib/shared/api-types.ts`.
- Git: baseline `6afcd1c` na branch `main` (decisão do CEO executada). Worktrees seguem fora. Remote aguarda credenciais do fundador.
- Política de commits (repetindo a proposta): sem commits automáticos; só CTO/DevOps executam git; checkpoint manual ao fim de cada rodada de relatórios ou antes de mudança estrutural, mensagem `checkpoint: <resumo>`; `main` única; ninguém faz checkout/reset/stash. **Aguardo aprovação para o primeiro checkpoint** (a árvore já tem mudanças de Frontend, DevOps, UX, Produto e Dados desde o baseline).
- `company/inbox/README.md` ainda descreve `ceo.md` como canal; o arquivo `ceo.md` agora está marcado LEGADO e o padrão é `company/inbox/ceo/<slug>.md`. Sugiro atualizar o README.
- Sem bloqueio; sigo com contratos e revisão de relatórios.
