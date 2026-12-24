# Inventario do Checkpoint 2 - para validacao do CTO (DevOps/SRE)

Preparado: 2026-12-24 16:56 (-03:00) · Autor: Head de DevOps/SRE
Estado: **PREPARADO, NAO COMMITADO por DevOps.** Politica (BOARD): 1 commit de checkpoint,
so com suite verde e apos validacao do CTO; execucao git coordenada CTO/DevOps.
Re-snapshot obrigatorio antes do commit: o HEAD moveu durante este preparo
(`493dfff` -> `d002a7d` -> `0276b8b`) e a arvore muda em minutos (sessoes ativas).

## Snapshot git (16:56)

- HEAD: `0276b8b checkpoint: ciclo 2 CTO - revisao P0-3/health Backend aprovada, divergencias Frontend registradas, suite leve verde`
  (70 arquivos, 1715+/93-; inclui `scripts/health-check-ephemeral.mjs` c/ fases 200+503 e `scripts/ops-status.mjs` ja commitados).
- Working tree naquele instante: 17 arquivos modificados (106 insercoes, 17 delecoes) + 2 untracked.
- Ignorados confirmados (`git check-ignore`): `backups/*.json`, `.local-db`, `.env` - nenhum dump/segredo entra no commit.

## Residuo por dono (arquivo -> area responsavel)

| Arquivo | Dono provavel |
|---|---|
| `company/BOARD.md`, `company/CEO-LOG.md`, `company/DASHBOARD.md` | CEO/CTO |
| `company/data/METRICS.md`, `company/data/WEEKLY-REVIEW.md`, `company/data/reconcile-p03.mjs`, `company/reports/dados.md` | Dados |
| `company/design/sprint-b-review.md`, `company/inbox/ceo/ux.md`, `company/reports/ux.md` | UX/UI |
| `company/inbox/ceo/financeiro.md`, `company/reports/financeiro.md` | Financeiro |
| `company/inbox/ceo/suporte.md`, `company/reports/suporte.md` | Suporte |
| `company/reports/cto.md` | CTO |
| `company/reports/frontend.md` | Frontend |
| `next-env.d.ts` | gerado pelo Next (dev vs build: `.next-pglite/dev/types` x `.next-pglite/types`) - CTO decide incluir ou reverter |
| `?? .qa-baseline-server.cmd` | QA - reapareceu como untracked apos o delete commitado em `0276b8b`; dono confirma se volta |
| `?? company/design/sprint-b-visual-checklist.md` | UX/UI |

## Gates com evidencia (nao declarados por DevOps sem fonte)

- DevOps neste tick: `node_modules/.bin/tsc.cmd --noEmit` exit 0 (sem saida); `npm.cmd run lint` exit 0; health efemero 200+503 PASS (relatorio DevOps 16:56).
- Backend (declaracao em `company/reports/backend.md`, ciclos 1/2/5): lint limpo, tsc limpo, `npm.cmd test` 71/71, `build:local` EXIT=0 com rota `/api/health` dinamica.
- CTO: subjects de `493dfff`/`d002a7d`/`0276b8b` declaram "suite leve verde".
- Pendentes: `test:e2e`/`test:offline`/`test:ui`/`test:responsive` (QA; exigem app no ar - externa :3000 fora neste tick).

## Proposta de commit (1, apos re-snapshot + OK do CTO)

Mensagem sugerida: `checkpoint: residuo pos-ciclo-2 (dados/ux/financeiro/suporte/frontend) - suite leve verde`

Comandos de referencia (NAO executados por DevOps):
```powershell
git status --short
git diff --stat
# CTO revisa donos/decisoes acima (next-env.d.ts, .qa-baseline-server.cmd)
# suite leve verde re-run + validacao do CTO
git add -A
git commit -m "checkpoint: residuo pos-ciclo-2 (dados/ux/financeiro/suporte/frontend) - suite leve verde"
```

## Riscos do residuo

- Arvore em edicao ativa por varias sessoes: contagens acima envelhecem em minutos.
- `next-env.d.ts` alterna entre paths dev/build a cada `next dev`/`build:local` (churn gerado).
- Avisos LF->CRLF no working copy (`.gitattributes` entrou em `0276b8b`; normalizar e do CTO).

## Atualizacao B1-B3 (24/12 16:59) - implementacao ja commitada pelo CTO

- `git log --oneline -- scripts/db-dump-integrity.mjs` = `1ad85c4` (checkpoint do CTO): scripts B1-B3 (`db-dump-integrity.mjs` novo, `db-backup.mjs`, `db-restore.mjs`, `db-restore-test.mjs`) estao TRACKED e com working tree limpo (`git status --short -- scripts` vazio neste tick).
- Antes/depois: em `0276b8b`, `db-backup`/`db-restore` nao tinham checksum (so `formato !== 1`, linha 13 do restore); em `1ad85c4` ha checksum SHA-256 no dump e validacao pre-TRUNCATE. Reteste isolado sobre o codigo commitado: fresco PASS, adulterado FAIL, injecao FAIL (relatorio DevOps 16:59).
- Residuo DevOps no working tree: apenas documentacao (`company/inbox/ceo/devops.md`, `company/reports/devops.md`, este inventario) - entra no proximo checkpoint coordenado com o CTO. Nenhum commit feito por DevOps.

## Checkpoint 3 (preparacao 24/12 17:03) - NAO COMMITADO; so via CTO com suite verde

- HEAD `1ad85c4`; snapshot: 63 modificados + 17 untracked em todas as areas (CTO re-snapshot antes do commit - a arvore muda a cada tick).
- DevOps pendente (8 arquivos): `scripts/db-restore.mjs`, `scripts/db-restore-test.mjs` (checksum obrigatorio por padrao no restore; legado so com `MEQE_ALLOW_LEGACY_DUMP=1`) + `company/devops/{BACKUP-POLICY,RUNBOOK-RECOVERY,STATUS,CHECKPOINT-2-INVENTORY}.md`, `company/inbox/ceo/devops.md`, `company/reports/devops.md`.
- Gates antes do commit (CTO valida): lint exit 0 e matriz de restore isolada (integro/adulterado/injecao/legado) evidenciadas por DevOps neste ciclo; suite completa (tsc/unit/e2e/offline) e escopo final sao do veredito do CTO/QA.
- Mensagem sugerida: `checkpoint: B1-B3 checksum obrigatorio no restore (DevOps) + residuo ciclo 3 - suite verde`
- Nenhum commit por DevOps; nenhuma tarefa agendada; criptografia segue proposta aguardando decisao/chave do CEO/Pedro.