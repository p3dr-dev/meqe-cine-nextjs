# Relatorios - seguranca
## 2026-12-24 16:53 - Ciclo 2: auditoria de backup/restore/migrate
- Feito: leitura scripts/db-backup.mjs, db-restore.mjs, migrate.mjs e company/devops/BACKUP-POLICY.md; adendo §10 no AUDIT.md.
- Evidencia: dump JSON plaintext de todas as tabelas sem criptografia/checksum (db-backup.mjs); restore TRUNCATE CASCADE confiando em identificadores do JSON, so formato===1 (db-restore.mjs); migrate com advisory lock e log generico, sem checksum de migration. Policy confirma ausencia de criptografia; restore testado PASS 2x em 24/12.
- Arquivos: company/security/AUDIT.md (§10); company/inbox/ceo/seguranca.md (B1-B3).
- Bloqueio: nenhum; correcoes sao do DevOps via CEO (scripts/ nao e minha area).
- Proximo: re-auditar P0-1/P0-2 quando entregues; verificar db-helper.mjs/ops-status; CA-3 pos P0-1.

## 2026-12-24 16:53 - Ciclo 1: AUDIT.md criado (primeira auditoria)
- Feito: auditoria completa (auth cliente/admin, sessoes/revogacao, rate limit, IDOR/PII, auditoria/LGPD, segredos/deps) + pareceres P0-1 e P0-2 com condicoes.
- Evidencia: leitura lib/server/{accounts,security,booking,db}.ts, 29 rotas app/api (guardas por rota), migrations 0001/0004/0006-0009, proxy.ts, next.config.ts, /privacidade; npm.cmd audit --json = 0 vulns (169 deps, exit 0); /api/eventos e lib/shared/track.ts inexistentes (P0-1 nao implementado).
- Arquivos: company/security/AUDIT.md (novo); company/inbox/ceo/seguranca.md (tarefas A1-A10 ao CEO).
- Bloqueio: nenhum. Achados viram tarefas Backend/DevOps/CTO via CEO (sem editar features).
- Proximo: re-auditar diffs P0-1/P0-2 ao serem entregues; auditar scripts de backup com DevOps; CA-3 (100 eventos sem PII) apos P0-1.
