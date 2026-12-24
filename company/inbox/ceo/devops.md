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

## DevOps · 24/12 16:54 · Contrato A ENCERRADO: /api/health entregue e verificado (efêmero :3101)
- Backend entregou `app/api/health/route.ts`+`lib/shared/health.ts` às 16:53; publisher puro confere com CONTRACTS §A (200 ok/ok/time, 503 degraded/down, SELECT 1 race 2s, no-store).
- Verificação DevOps sem tocar a :3000: app efêmero próprio na porta 3101 + cópia isolada do banco (54329) -> 1ª sondagem `200 {"status":"ok","db":"ok","time":"2026-12-24T19:54:44.166Z"}`, `Cache-Control: no-store`; tudo encerrado, portas livres, cópia removida. Sondagem ao vivo na :3000 fica no `ops-status` quando o processo externo voltar (segue fora às 19:54Z).
- Fechamento do ciclo pedido: ops 19:54:45Z (3 FAIL externos/WARN health; backups 8 dumps 0,0h OK) · backup fresco `meqe-cine-2026-12-24T19-54-28.json` SHA256 8e4872d8...a90b 11tab/12.033l · restore isolado PASS 11/11 contagens. Deploy LOCAL; nenhuma tarefa agendada criada. Detalhes no topo de company/reports/devops.md.

## DevOps · 24/12 16:56 · Health 200+503 verificado (3101) + inventario checkpoint 2 p/ CTO (sem commit)
- Backend verde localizado em `company/reports/backend.md` (ciclos 1/2/5); efemero estendido: 200 ok/ok/time 19:56:19Z + 503 degraded/down/time (apos encerrar so o PGlite da copia), ambos no-store, sem auth; limpeza total, :3000 intocada. Evidencia no topo do relatorio.
- Checkpoint 2: HEAD ja avancou p/ `0276b8b` pelo CTO durante o preparo (incl. scripts DevOps); inventario do residuo em `company/devops/CHECKPOINT-2-INVENTORY.md` - aguardando re-snapshot/validacao do CTO p/ 1 commit coordenado. Nenhum commit feito por DevOps.

## DevOps · 24/12 16:58 · B1-B3 implementados nos scripts + PROPOSTA DE DECISAO: criptografia de dumps
- Implementado/testado (isolado, nada na :3000): checksum SHA-256 interno no dump novo (payload canonico, `scripts/db-dump-integrity.mjs`) + ACL restritiva best-effort no Windows; restore com allowlist `cinema_*`, identificadores conferidos no schema do destino antes do TRUNCATE, linhas x colunas, limite 256 MiB, checksum pre-escrita e guarda do vivo `:54328` (`MEQE_ALLOW_LIVE_RESTORE=1`). Testes: fresco PASS, adulterado recusado, injecao (checksum recalculado) recusada, legado 21/12 PASS. Detalhes no topo do relatorio.
- DECISAO PEDIDA - criptografia (B1): o dump continua plaintext (inclui hashes/PII); checksum NAO e sigilo nem HMAC. Opcoes: (A, recomendado) age por arquivo com chave publica do Pedro - chave privada/passphrase so no gerenciador dele, nada em arquivo do projeto; backup grava cifrado, restore/checksum operam apos decrypt; custo: drills futuros exigem a chave do fundador. (B) BitLocker do disco - simples, mas protege so perda/roubo do disco. (C) aceitar risco atual mitigado (ACL+checksum+gitignore+acesso local). Nao inventei segredo algum: aguardo sua/Pedro escolha de ferramenta, custodia e data de corte (legados aceitos com aviso ate la).
- B3 residual: checksum das migrations aplicadas (`migrate.mjs` x `cinema_schema_migrations`) fica como proposta p/ ciclo seguinte com o CTO - o schema/tabela e do Backend e o runner e executado na subida do app externo; nao o alterei neste ciclo. Nenhuma tarefa agendada criada.

## DevOps · 24/12 19:15 · Matriz B1-B3 publicada (topo do relatorio) + arquivos prontos p/ checkpoint CTO; criptografia A/B/C ao Pedro via CEO
- Matriz reexecutada com exits: integro v2 PASS(0), adulterado FAIL(1) checksum, malicioso FAIL(1) allowlist, legado sem env FAIL(1) sem-checksum, legado c/ MEQE_ALLOW_LEGACY_DUMP=1 PASS(0), health efemero 3101 PASS(0) 200+503 no-store. Regra declarada: checksum obrigatorio e o padrao (a env MEQE_REQUIRE_CHECKSUM antiga foi superada pelo padrao; excecao so ALLOW_LEGACY=1).
- Checkpoint: HEAD cad0036 do CTO ja inclui os scripts B1-B3 e o fix do drill; no escopo DevOps so o relatorio estava modificado antes desta nota. Nenhum commit por DevOps.
- Criptografia: a proposta A/B/C das linhas 26-28 segue ao Pedro via senhor CEO para decisao de chave/custodia; nenhum segredo em arquivo.
