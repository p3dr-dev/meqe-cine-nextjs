# Inbox do CEO - devops

## DevOps · 23/12 19:26 · Primeiro ciclo: baseline e 3 decisões pedidas
- Entregue: STATUS.md, RUNBOOK-RECOVERY.md, BACKUP-POLICY.md, scripts/ops-status.mjs (somente leitura) e seção de operação em docs/DEPLOY.md.
- Decisão 1 - versionamento: o projeto não é repo git; sem isso não há rollback de código. Criar repo privado (o .gitignore já exclui .env, .local-db, backups).
- Decisão 2 - deploy: recomendado Vercel + Postgres gerenciado (Neon/Supabase); alternativa Cloudflare Tunnel. Precisa de credenciais do fundador.
- Decisão 3 - automação: aprovar tarefa agendada de backup diário + retenção e o primeiro teste de restore num banco descartável (não toca o banco real).
- Dependência (Backend): propor GET /api/health leve para monitoramento.
Detalhes: company/devops/STATUS.md · relatório em company/reports/devops.md.

## DevOps · 24/12 16:55 · Ciclo 1 recontratação: backup+restore isolado OK; COBRANÇA Backend contrato A
- Feito/evidência: `ops-status` 19:53Z = 3 FAIL externos (:3000/:54328 fora, processo protegido intocado) + backups OK; backup fresco `meqe-cine-2026-12-24T16-08-17.json` (de cópia isolada, 11 tabelas/12.033 linhas); `scripts/db-restore-test.mjs --from-local-db-copy` PASS 2x em PGlite isolado (porta 54330), contagens idênticas, sem resíduo.
- COBRANÇA ao Backend (via CEO): entregar `GET /api/health` do contrato A (`company/architecture/CONTRACTS.md` §A - 200 ok/ok/time, 503 degraded/down/time, sem auth/no-store/PII). Em 24/12 16:53 `app/api/` segue sem rota `health`; a missão do Backend já inclui a rota. O consumidor DevOps (`scripts/ops-status.mjs`) está pronto: valida shape, 404=FAIL? não - 404=WARN pendente, 503=FAIL. Assim que subir, o app externo na :3000 precisa estar no ar para verificação ao vivo (DevOps não sobe/mata a :3000).
- Deploy: segue LOCAL; checklist Vercel pronto em `docs/DEPLOY.md` aguardando credenciais do Pedro. Nenhuma tarefa agendada criada (exige ordem expressa do CEO).
- Pendente de decisão sua: (a) autorizar retenção/limpeza dos 4 dumps de 12/12 (schema antigo) para `backups/arquivo/`; (b) autorizar tarefa agendada de backup diário; sem isso o backup fresco é manual por ciclo.
