# Runbook de Recuperação - Meqe Cine

Área: DevOps/SRE · Versão 1 · 2026-12-23
Este runbook é um guia. O **ensaio de restore isolado** (Cenário B, passo 3) foi executado em 24/12/2026 via `scripts/db-restore-test.mjs` (PASS); o restore no banco vivo destes cenários **não** foi executado.
Leitura recomendada antes: `company/devops/STATUS.md` e `docs/DEV-SERVER.md`.

## Princípios

1. Primeiro preservar, depois reparar: nunca restaurar por cima do estado atual sem um backup dele.
2. Validar antes de agir: o dump é válido? É o ambiente certo (dev/staging/produção)?
3. Restore em produção só com aprovação do CEO/fundador.
4. Registrar tudo: hora, comandos, saída relevante, decisão - no relatório DevOps.
5. Nunca colar segredos, tokens ou dados pessoais nos relatórios.
6. Não matar processo que você não identificou como deste projeto.

## 0. Triagem (30 segundos)

```powershell
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 3000,54328 } |
  Select-Object LocalAddress,LocalPort,OwningProcess
try { (Invoke-WebRequest http://127.0.0.1:3000 -UseBasicParsing -TimeoutSec 8).StatusCode } catch { 'SEM RESPOSTA: ' + $_.Exception.Message }
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId,ParentProcessId,CommandLine
```

| Sintoma | Cenário |
|---|---|
| 3000 e 54328 ausentes | A - servidor caiu |
| 3000 responde, 54328 ausente | A/B - banco caiu |
| 54328 no ar, app com 5xx | B/D - banco ou build |
| app responde, dados errados/faltando | B - restore |
| produção (Vercel) fora | E |

## A. Dev server caiu (portas ausentes)

1. Confirmar que não há processo órfão nas portas:
```powershell
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 3000,54328 } |
  Select-Object LocalPort,OwningProcess
Get-CimInstance Win32_Process -Filter "ProcessId=<pid>" | Select-Object CommandLine
```
   Se o PID for do projeto (`pglite-socket`/`next`), avaliar reaproveitar; se for desconhecido, não tocar.
2. Criar/atualizar `start-dev.cmd` na raiz do projeto:
```bat
@echo off
cd /d C:\Users\Tavimm\Documents\pedro\meqe-cine-nextjs
set "MEQE_EXTRA_ALLOWED_HOSTS=.lhr.life,.trycloudflare.com"
npm run dev > "logs\dev-server.log" 2>&1
```
   (`CINEMA_ADMIN_TOKEN` e `RATE_LIMIT_SECRET` são gerados automaticamente no dev; o token aparece no log.)
3. Subir via WMI (fora do job do shell):
```powershell
Invoke-CimMethod -ClassName Win32_Process -MethodName Create `
  -Arguments @{ CommandLine = 'cmd /c "C:\Users\Tavimm\Documents\pedro\meqe-cine-nextjs\start-dev.cmd"' }
```
4. Verificar (esperar até ~60 s):
```powershell
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 3000,54328 }
(Invoke-WebRequest http://127.0.0.1:3000 -UseBasicParsing).StatusCode   # esperado 200
Get-Content logs\dev-server.log -Tail 30
```
5. Se o log mostrar erro de banco → Cenário B; erro de build → Cenário D; porta ocupada → investigar o PID antes de qualquer ação.

## B. Banco local perdido/corrompido (restore do dump JSON)

> O restore é destrutivo por natureza (TRUNCATE + recarga). Em dados reais exige aprovação.

1. **Backup do estado atual** (mesmo suspeito), com o banco ativo:
```powershell
$env:DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:54328/postgres'
npm run db:backup   # gera backups/meqe-cine-<agora>.json
# Se o PowerShell bloquear npm (execution policy), use: node scripts/db-backup.mjs
```
   Se o banco nem sobe, com o servidor parado copie a pasta: `Copy-Item .local-db .local-db-corrompido-<data> -Recurse` (nunca apague o original).
2. **Escolher e validar o dump**:
```powershell
$f = 'backups\meqe-cine-<data>.json'
$j = Get-Content $f -Raw | ConvertFrom-Json
$j.formato        # deve ser 1
$j.criadoEm
($j.tabelas.PSObject.Properties | ForEach-Object { $_.Name }) -join ', '
($j.tabelas.PSObject.Properties | ForEach-Object { $_.Value.linhas.Count } | Measure-Object -Sum).Sum
```
   Critérios: JSON abre, `formato = 1`, contém as tabelas `cinema_*` esperadas, contagens plausíveis (> 0 nas tabelas de dados) e, em dumps novos, `checksum` SHA-256 interno conferindo - o restore recusa (sem escrever nada) dump adulterado, tabela fora da allowlist `cinema_*`, coluna inexistente no destino, linha com chaves != colunas ou arquivo > 256 MiB; dump sem checksum e recusado por padrao (legado so com `MEQE_ALLOW_LEGACY_DUMP=1` explicito e sem `MEQE_REQUIRE_CHECKSUM=1`, que tem precedencia) e o alvo vivo `:54328` exige `MEQE_ALLOW_LIVE_RESTORE=1` apos backup fresco.
3. **Ensaio em banco descartável** (recomendado; não toca no banco real). Preferencial automatizado (24/12): `node scripts/db-restore-test.mjs --from-local-db-copy` - faz backup de uma cópia isolada de `.local-db`, sobe PGlite vazio em porta de teste (54330), migra, restaura, confere contagens dump x banco, encerra os servidores que subiu e remove os diretórios `.local-db-restore-*` (use `--keep` para inspecionar). Manual equivalente:
```powershell
# terminal 1 - banco de teste novo em outra porta:
node_modules\.bin\pglite-server.cmd --db=./.local-db-restore-test --port=54329 --max-connections 5 --include-database-url
# terminal 2 - com a URL impressa pelo servidor de teste:
$env:DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:54329/postgres'
$env:MIGRATION_DATABASE_URL = $env:DATABASE_URL
npm run db:migrate
npm run db:restore -- backups\<arquivo>.json
```
   Conferir contagens por tabela; encerrar o terminal do banco de teste (Ctrl+C) ao fim.
4. **Restore definitivo** (com o banco real ativo):
```powershell
$env:DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:54328/postgres'
npm run db:restore -- backups\<arquivo>.json
npm run db:migrate      # idempotente, garante o schema atualizado
```
5. **Verificar**: contagens por tabela, login de conta, login do painel `/admin`, uma compra de teste em sessão demo, `npm run test:e2e` se possível.
6. **Rollback**: se o resultado for pior, restaurar o backup do passo 1 pelo mesmo procedimento.
7. Registrar no relatório: arquivo usado, contagens antes/depois, tempo, decisão.

## C. Backup inválido/parcial

1. Validar como no B.2.
2. Se falhar, tentar o próximo mais novo: `Get-ChildItem backups\*.json | Sort-Object LastWriteTime -Descending`.
3. Nunca "consertar" um dump à mão.
4. Registrar o arquivo inválido e mover para `backups\invalidos/` (sem apagar).

## D. Build quebrado

1. Preservar o build atual: `Copy-Item .next-pglite .next-pglite-anterior -Recurse`.
2. `npx tsc --noEmit` → `npm run lint` → `npm run build:local`.
3. Se `node_modules` estiver corrompido, `npm ci` só com aprovação (reescreve node_modules).
4. Verificar `npm run start:local` antes de considerar recuperado.

## E. Produção (Vercel + Postgres) fora

1. Verificar status do provedor e os logs em Vercel → Deployments/Functions.
2. Erro de app: Vercel → Deployments → promover o deploy anterior que funcionava (rollback imediato).
3. Erro de banco: usar snapshot do provedor quando existir; sem snapshot, criar banco novo, restaurar com `MIGRATION_DATABASE_URL` apontando para ele, validar e só então trocar `DATABASE_URL` (nunca restaurar por cima do banco em uso).
4. Depois: conferir domínio, `APP_BASE_URL`, login `/admin`, uma compra de teste.
5. Requer credenciais do operador (Vercel/Neon/Supabase), que só o fundador fornece.

## F. Segredo exposto

1. Rotacionar imediatamente: `CINEMA_ADMIN_TOKEN`, `RATE_LIMIT_SECRET`, senha do banco (`DATABASE_URL`).
2. Encerrar sessões administrativas e de contas afetadas.
3. Procurar uso indevido na auditoria (`cinema_account_audit`) e nos logs do provedor.
4. Avisar CEO/fundador; se dados pessoais foram afetados, avaliar notificação LGPD.
5. Registrar o incidente sem repetir o valor do segredo.

## G. Demo pública / túnel caiu

1. Subir de novo: `ssh -R 80:127.0.0.1:3000 serveo.net` (encaminhar para 127.0.0.1, não localhost).
2. A URL rotaciona; o domínio precisa estar em `MEQE_EXTRA_ALLOWED_HOSTS` para POSTs funcionarem.
3. Alternativa na mesma rede: `http://<ip-local>:3000`.

## Encerramento de incidente

- Linha do tempo, causa raiz provável, ação tomada, dados perdidos (sim/não), pendências.
- Atualizar `company/devops/STATUS.md` se o ambiente mudou.
- Entrada em `company/reports/devops.md` e aviso ao CEO se houve perda ou risco de dados.

## Nunca faça

- Apagar `.local-db` (ou qualquer banco).
- Restore sem backup do estado atual.
- Restore em produção sem aprovação e sem snapshot.
- Matar processos que não identificou.
- Copiar dump de backup para fora da máquina sem pedido explícito.
- Colar segredos ou dados pessoais em relatório, log ou mensagem.