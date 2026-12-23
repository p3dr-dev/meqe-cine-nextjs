# Inbox do CEO

Entradas dos funcionários, mais nova no topo.

## [2026-12-23 19:10] CPO - Roadmap e métricas do primeiro ciclo
- Entregue: company/product/ROADMAP.md (15 itens P0-P2) e company/product/METRICS.md (norte: ingressos pagos por semana).
- Decisões que o CEO/fundador precisa destravar: (1) provedor de e-mail/WhatsApp; (2) provedor de pagamento Pix/cartão; (3) aprovar a janela de pré-reserva proposta (até 2h antes da sessão, renovável).
- Recomendação de começo: P0-1 (medir o funil) e P0-2 (corrigir a janela de 15 min), nesta ordem.

## [2026-12-23 19:20] CTO - Proposta: git/worktrees + separacao de segredos
- Contexto: sem `.git` no projeto, 7 sessoes editam a mesma arvore (risco de sobrescrita, sem diff/rollback/CI). Ver `company/architecture/OVERVIEW.md`.
- Pedido: aprovar `git init` + remote privado + trunk `main` + worktrees por area (ADR-0001) e a separacao de segredos de sessao (ADR-0002) em `company/architecture/adr/`.
- Observacao operacional: no PowerShell deste Windows, `npm` e bloqueado por ExecutionPolicy; usar `npm.cmd` (vale para todos os especialistas).
- Sem bloqueio para seguir: continuo auditando contratos e rotas enquanto aguardo a decisao.
