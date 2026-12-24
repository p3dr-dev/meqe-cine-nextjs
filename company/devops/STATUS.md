# Status de Operações - Meqe Cine (DevOps/SRE)

Atualizado: 2026-12-24 16:53 (-03:00) · Autor: Head de DevOps/SRE
Evidência: leitura direta do ambiente (Get-NetTCPConnection, Get-CimInstance, Invoke-WebRequest, arquivos do projeto). Nenhum servidor foi iniciado ou parado para este levantamento.

## Atualização 24/12/2026 16:53 (-03:00) - ciclo 1 da recontratação (supersede o §1/§5 de 23/12 onde divergirem)

- `node scripts/ops-status.mjs` (19:53Z): **3 FAIL** - PGlite :54328 e app :3000 fora do ar (processo externo protegido, não tocado), `GET /` sem resposta; WARN `GET /api/health` não verificado. OK: backups (7 dumps, mais novo há 3,8 h), build local há 0,2 dia, disco 51,0 GB livres.
- Backup fresco gerado do banco local: `backups/meqe-cine-2026-12-24T16-08-17.json` (13:08 -03:00; 11 tabelas, 12.033 linhas) - obtido de **cópia isolada** de `.local-db` na porta de teste 54329, pois o banco vivo estava fora; o `.local-db` original nunca foi aberto.
- Restore validado em ambiente isolado: `node scripts/db-restore-test.mjs --from-local-db-copy` **PASS** (e 2ª execução `--dump` PASS) - PGlite vazio na 54330 + migrate + restore com contagens idênticas por tabela; servidores de teste encerrados, portas livres, diretórios `.local-db-restore-*` removidos.
- Health: contrato A do CTO (`company/architecture/CONTRACTS.md`) segue **pendente do Backend** - `app/api/` sem rota `health` em 24/12; `ops-status.mjs` já consome o contrato (200/503/404). Cobrança formal em `company/inbox/ceo/devops.md`.
- Git: §1 de 23/12 está superado - existe baseline `6afcd1c` (BOARD 23/12); nenhum checkpoint novo sem suíte verde + validação do CTO.
- Deploy segue **LOCAL** (credenciais Vercel pendentes do fundador Pedro); checklist em `docs/DEPLOY.md` atualizado.
- Health (24/12 16:54, superando o item acima): rota do contrato A **entregue pelo Backend** às 16:53 e verificada por DevOps em app efêmero na :3101 com cópia isolada do banco - `200 {status ok, db ok, time}` + `Cache-Control: no-store` na 1ª sondagem; :3000 externa segue fora (sondagem ao vivo pendente dela; `ops-status` já cobre). Backup mais novo: `meqe-cine-2026-12-24T19-54-28.json` (3.062.555 bytes, SHA256 no relatório).
- Observabilidade/loops de saúde (24/12 16:55): `scripts/ops-status.mjs --json` (mesmos checks em JSON para loops/alertas; modo texto inalterado) e `scripts/health-check-ephemeral.mjs` permanente (contrato A em :3101 com cópia isolada, auto-limpeza, `RESULT_JSON`) - ambos verificados nos ciclos; agendamento segue proibido sem ordem escrita do CEO. Loop permanente por ciclo: `node scripts/health-loop.mjs` (ops --json + efemero em um comando; RESULT_JSON ok=health efemero, externalDown informativo).
- Segurança B1-B3 nos scripts operacionais (24/12 16:58): dump novo com checksum SHA-256 interno (`scripts/db-dump-integrity.mjs`, payload canonico) e ACL restritiva best-effort no Windows; restore valida allowlist `cinema_*`, identificadores/schema do destino, linhas x colunas, limite de 256 MiB e checksum antes do TRUNCATE, com guarda do vivo (`MEQE_ALLOW_LIVE_RESTORE=1`). Testes isolados: fresco PASS, adulterado recusado, injecao recusada, legado PASS. Criptografia = decisao pendente (chave do CEO/Pedro; proposta no inbox do CEO); checksum de migrations (B3) proposto ao CTO p/ ciclo seguinte (schema e do Backend).
- Aperto B1/B2 (24/12 17:03): checksum virou obrigatorio por padrao no restore (ausencia = recusa antes de qualquer escrita); legado formato 1 so com `MEQE_ALLOW_LEGACY_DUMP=1` explicito. Matriz isolada: integro PASS, adulterado FAIL, injecao FAIL, legado sem env FAIL, legado com env PASS. Unicos consumidores do `db-restore`: drill DevOps + script npm manual (QA nao referencia). Checkpoint 3 inventariado sem commit (ver CHECKPOINT-2-INVENTORY.md).

## 1. Resumo executivo

- Plataforma: Windows (máquina do fundador), Next.js 16 + PGlite local. (23/12: "não é repositório git" - SUPERADO pela atualização 24/12 no topo: baseline git `6afcd1c`.)
- Dev server no ar desde 22/12 06:35: Next em `0.0.0.0:3000` (PID 20416) + PGlite em `127.0.0.1:54328` (PID 20724); `GET /` responde **HTTP 200** (40.122 bytes).
- Build de produção local existente: `.next-pglite` (22/12 08:51). O `.next` é do modo dev.
- Backups: 5 dumps em `backups/`, o mais novo de **21/12 08:22** (1.069.726 bytes; válido: formato 1, 11 tabelas, 4.480 linhas). Há ~2 dias sem backup novo.
- **Não há deploy publicado, CI, monitoramento nem versionamento de código.** Esses são os riscos dominantes.

## 2. Como rodar

### 2.1 Desenvolvimento (banco + app juntos)
`npm run dev` = `pglite-server` (porta 54328, banco `.local-db`) + `scripts/dev-app.mjs` (roda migrações, cria sessão demonstrativa se o banco estiver vazio, sobe o Next em 3000 e gera `CINEMA_ADMIN_TOKEN`/`RATE_LIMIT_SECRET` efêmeros se não estiverem no ambiente).

No Windows, subir via WMI (docs/DEV-SERVER.md) - `Start-Process` a partir do shell herda o job object do harness e a árvore morre quando o comando termina:

```powershell
Invoke-CimMethod -ClassName Win32_Process -MethodName Create `
  -Arguments @{ CommandLine = 'cmd /c "<pasta>\start-dev.cmd"' }
```

### 2.2 Produção local (máquina única)
```
npm run build:local     # build com distDir .next-pglite
npm run start:local     # migra, serve em modo produção; aceita só banco local
```

### 2.3 Produção real
Caminhos documentados em docs/DEPLOY.md:
1. **Vercel + PostgreSQL gerenciado** (Neon/Supabase) - recomendado para clientes reais.
2. **Cloudflare Tunnel nomeado** mantendo tudo na máquina - bom para demo/uso interno.

Variáveis (`.env.example`): `DATABASE_URL`, `MIGRATION_DATABASE_URL`, `APP_BASE_URL`, `RATE_LIMIT_SECRET`, `CINEMA_ADMIN_TOKEN`, `PGPOOL_MAX`.

## 3. Como buildar

- Produção local: `npm run build:local` (saída `.next-pglite`).
- Build genérico: `npm run build`.
- Antes de buildar: `npx tsc --noEmit` e `npm run lint`.
- Suíte (QA): `npm run verify`, `npm run test:ui`, `npm run test:responsive`.
- Status operacional: `node scripts/ops-status.mjs` (somente leitura: portas, HTTP, frescor de backup, build, disco).
- Contagens do banco ativo (somente leitura): `node scripts/db-counts.mjs` com `DATABASE_URL` - serve para validar restore.

## 4. Backup e restore

- **Backup**: `npm run db:backup` (exige banco ativo e `DATABASE_URL`) → `backups/meqe-cine-<timestamp>.json`, um JSON por tabela.
  Fora da pilha de dev, exporte a URL antes: `$env:DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:54328/postgres'`.
- **Restore**: `npm run db:restore -- backups/<arquivo>.json` (transacional: TRUNCATE + reinserção + realinhamento de sequências).
- **Regras de ouro**: backup do estado atual antes de restaurar; validar o dump; testar num banco descartável antes do definitivo; aprovação do CEO/fundador para qualquer restore em dados reais.
- **LGPD/segurança**: os dumps contêm dados pessoais e hashes de senha. Não versionar, não compartilhar, não colar em relatório.
- Runbook passo a passo: `company/devops/RUNBOOK-RECOVERY.md`; política em `company/devops/BACKUP-POLICY.md`.
- Dumps validados em 23/12: 5/5 abrem com formato 1; os 4 de 12/12 têm 7 tabelas e 552 linhas (schema antigo).
- Backup novo em 23/12 19:19: 11 tabelas e contagens idênticas ao banco vivo (pedidos 1.989, itens 2.746, auditoria 2.926, usuários 205). O dump de 21/12 estava atrás do banco vivo (faltavam 1.426 pedidos, 1.854 itens, 2.345 auditorias, 109 usuários).
- `scripts/db-backup.mjs` agora lê tudo num snapshot consistente (`BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`).

## 5. Estado verificado (23/12/2026 ~19:10)

| Item | Valor observado |
|---|---|
| Next dev `0.0.0.0:3000` | PID 20416, desde 22/12 06:35 |
| PGlite `127.0.0.1:54328` | PID 20724, desde 22/12 06:35 |
| Processo `npm run dev` | PID 21248 |
| `GET http://127.0.0.1:3000` | HTTP 200, 40.122 bytes |
| `.next-pglite` | build de 22/12 08:51 |
| `.local-db` | dados do PGlite; `postmaster.pid` de 22/12 |
| `backups/` | 6 arquivos; mais novo 23/12 19:19 (contagens = banco vivo) |
| Disco C: | 39,5 GiB livres (42,4 GB) |
| Outra porta node | `::1:5173` (PID 19896) - não é deste projeto; não tocar |

## 6. Riscos priorizados

| # | Sev | Risco | Evidência | Mitigação |
|---|---|---|---|---|
| 1 | P0 | Sem versionamento de código | diretório não é repo git | repo + remoto privado (decisão do CEO) |
| 2 | P0 | Sem deploy publicado | nenhum ambiente público/domínio | escolher caminho do DEPLOY.md e montar staging |
| 3 | P0 | Backup velho e nunca verificado | último 21/12; nenhum teste de restore | backup diário + retenção + teste mensal |
| 4 | P1 | Processo único sem supervisão | dev server de 2 dias via WMI | watchdog/reinício documentado |
| 5 | P1 | Observabilidade zero | sem health, métricas, alertas, logs | endpoint de health + uptime + alerta |
| 6 | P1 | Segredos efêmeros em dev | token/RATE_LIMIT_SECRET gerados a cada execução | segredos estáveis e guardados em produção |
| 7 | P1 | Dumps com PII em texto claro | backups JSON completos | proteger pasta/cópia, retenção segura |
| 8 | P2 | PGlite single-writer | arquitetura local | Postgres gerenciado em produção |
| 9 | P2 | Logs/artefatos ad hoc na raiz | `.qa-e2e-server.log` etc. | pasta de logs + rotação |
| 10 | P2 | Operação depende da máquina do fundador | tudo local | deploy em nuvem (item 2) |

## 7. Lacunas de observabilidade

- Nenhum endpoint de saúde (`app/api/` não tem rota de health).
- Sem métricas (latência, 5xx, conexões ao banco), sem alertas, sem uptime check.
- Logs do servidor não têm destino gerenciado nem rotação.
- Nenhuma verificação de frescor dos backups.
- Sem dashboard operacional; a auditoria do produto (`cinema_account_audit`) não é exportada para operação.

## 8. Plano de 30 dias

**Semana 1 (25-31/12) - baseline e recuperabilidade**
- STATUS.md + RUNBOOK-RECOVERY.md (feito neste ciclo).
- Script `ops-status` somente leitura (portas, HTTP, frescor de backup) - feito 23/12 em `scripts/ops-status.mjs`.
- Backup diário com retenção (7 diários / 4 semanais) e cópia protegida - política escrita em `company/devops/BACKUP-POLICY.md`; automação depende de aprovação.
- Primeiro teste de restore num banco descartável (com aprovação; nunca em produção).

**Semana 2 (01-07/01) - continuidade**
- Watchdog de reinício do dev server e política de reinício.
- Rotação de logs + pasta `logs/`.
- Checagem automática do build de produção local.

**Semana 3 (08-14/01) - entrega**
- CI local (lint, unit, build) e decisão do caminho de deploy no BOARD.
- Staging com Postgres gerenciado e segredos estáveis.
- Primeiro ambiente público.

**Semana 4 (15-21/01) - observabilidade e incidentes**
- Health endpoint + uptime check + alerta.
- Métricas mínimas e dashboard.
- Runbooks de incidente (5xx, banco fora, segredo exposto, perda de dados) e simulacro.

## 9. Regras rápidas

- Nunca iniciar servidor com `Start-Process` no Windows; usar WMI.
- Não deixar processos em background além do servidor.
- Backup novo antes de qualquer migração ou restore.
- Restore só com validação prévia e aprovação para dados reais.
- Segredos nunca em relatórios, logs ou dumps compartilhados.