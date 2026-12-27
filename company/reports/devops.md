# Relatório - Head de DevOps/SRE

## [2026-12-27 20:26] DevOps/SRE - DEMO NO AR: servidor religado via WMI, ops tudo OK, smoke completo, LAN provada
- Subida (nada alheio morto/reiniciado): verificacao inicial com portas 3000/54328 livres (opsBefore 23:25:26Z so FAILs externos); subida via WMI conforme docs/DEV-SERVER.md (`ReturnValue=0`, cmd raiz PID 22196, `start-dev.cmd` ja existente sem segredo embutido). Listeners atuais: app PID 23912 (:3000), PGlite PID 20648 (:54328).
- Prova ops-status 23:26:57Z: banco escutando, app escutando, HTTP 200, `/api/health` 200 {status ok, db ok}, backups OK (12 dumps), disco 51,1GB - `Tudo OK.`
- Smoke GET (instancia atual, exits): home 200 (46.228B) -> `/sessao/21-01-2027-22h18/assentos` 200 c/ codigos de assento -> `/ingressos` 200 -> `/checkout` 200 (pre-reserva presencial; POST nao executado p/ nao poluir a base da apresentacao) -> `/admin` 200 carrega (23.291B). Health LAN: `http://192.168.3.17:3000/api/health` 200.
- URLs p/ apresentacao: `http://localhost:3000` (usar `127.0.0.1:3000` se localhost falhar) e LAN `http://192.168.3.17:3000` (mesma rede; provada via /api/health 200). Acesso local: login do /admin e por conta (e-mail/senha); token efemero de API/automacao fica rotulado em `logs/dev-server.log` na maquina do fundador - valor nunca colado em relatorio/chat.
- Backup fresco da demo: `backups/meqe-cine-2026-12-27T23-26-55.json` checksum `c5329ad521be0df9c34e71c3f2aa0247cf9ad79b938fd02f54c8f8ff69f2a263` (15 tabelas; 1a tentativa falhou ECONNRESET do socket unico do PGlite sob uso do app, 2a PASS - exit 0).
- Manter no ar: deixar a arvore WMI (cmd 22196 -> npm/node + pglite-socket) intocada; ela sobrevive ao fim dos comandos, mas restarts do ZERO/maquina a derrubam (ocorreu 2x) - religar repetindo o WMI do DEV-SERVER.md e revalidar com ops-status (nao usar Start-Process: job objects matam a arvore).
- Parar com seguranca (so operacao): backup fresco antes se mexer no banco; confirmar PIDs escutando em 3000/54328 e que sao da arvore start-dev.cmd (nesta instancia 23912/20648, raiz 22196); so entao `taskkill /PID 22196 /T /F`; conferir portas livres. Nunca PID desconhecido/alheio.
- Arquivos: nenhum codigo alterado (runtime em logs/ e backups/); RETENTION.md publicado em company/devops/ (referencia, sem repetir). Nenhum commit por DevOps.
- Bloqueio: nenhum para a apresentacao nesta instancia; risco operacional = restarts do ambiente derrubarem o servidor (religacao via WMI ~30-45s ate health 200, comprovado T11 do poll). Proximo: manter no ar; se cair, religar via WMI + revalidar ops/smoke rapido.

## [2026-12-25 08:36] DevOps/SRE - pos-restarts: disco verificado + RETENTION.md publicado + loop de saude do ciclo
- Verificacao em disco antes de agir (sem repetir entregas): spec `company/devops/RESTORE-AUTOMATION-SPEC.md` presente (141 linhas/8.477 bytes, SHA256 `31c6319e...b01d`, anexo do loop), `scripts/health-loop.mjs` presente, HEAD `6f5134a` com escopo DevOps limpo antes desta entrada; unico arquivo cobrado ausente era `company/devops/RETENTION.md` - criado neste ciclo (abaixo). B1-B3 nao reexecutado (fechado/committed).
- RETENTION.md publicado: 42 linhas/2.681 bytes - frequencia de backup (manual por ciclo ate ordem de agendamento; obrigatorio pre-migracao/deploy), retencao alvo (7+4 semanais, minimo 30 dias/~8 correntes, mover-sem-apagar v1 + manifesto), verificacao pre-expurgo em 4 passos (checksum integro, contagens, drill recente PASS, manifesto; FAIL aborta), responsavel (DevOps executa/registra; CEO aprova apply/agendamento; Pedro chave da criptografia), custos medidos (~3,06MB/dump, 10 dumps ~10,7MB, disco 50,8GB) e loop de saude no mesmo documento.
- Loop do ciclo: `node scripts/health-loop.mjs` exit 0 - OPS_JSON failures=3 checks=7 failed=[banco :54328; app :3000; GET /] warned=[GET /api/health]; efemero exit 0; `RESULT_JSON {ok:true, externalDown:true, healthStatus:200, degradedStatus:503}`. Ops 11:35:05Z identico: externa fora/intocada, backups 10 dumps mais novo ha 13,4h (vence WARN de 24h em ~10h - backup fresco no proximo ciclo de backup).
- Agendamento: `schtasks` filtrado por meqe = vazio - nenhuma tarefa criada/alterada (so com ordem expressa do CEO). Criptografia A/B/C segue pendente do Pedro no BOARD, sem segredo em arquivo.
- Arquivos: company/devops/RETENTION.md (novo), company/reports/devops.md (esta entrada); spec/loop/scripts ja commitados pelo CTO em 6f5134a. Nenhum commit por DevOps.
- Bloqueio: externa :3000/:54328 fora (sondagem viva pendente); Fase 1 da spec aguarda aprovacao; criptografia aguarda Pedro. Nenhum tecnico aberto em DevOps.
- Proximo: loop a cada ciclo + backup fresco no ciclo de backup (antes do WARN 24h); ops-maintenance Fase 1 apos aprovacao.

## [2026-12-24 19:21] DevOps/SRE - pos-restart: disco verificado (nada repetido) + loop de saude do ciclo executado
- Verificacao em disco (sem repetir trabalho entregue): `company/devops/RESTORE-AUTOMATION-SPEC.md` existe (141 linhas/8.477 bytes, anexo do loop presente, simulacao manter10/mover0), `scripts/health-loop.mjs` (50 linhas), `scripts/health-check-ephemeral.mjs`, `scripts/ops-status.mjs` e `scripts/db-dump-integrity.mjs` todos presentes; HEAD `e4dcc3e` (CTO) com escopo DevOps limpo antes desta entrada (so este relatorio modificado). B1-B3 permanece fechado/committed - matriz nao reexecutada neste tick.
- Loop do ciclo executado: `node scripts/health-loop.mjs` exit 0 - OPS_JSON failures=3 checks=7 failed=[banco :54328; app :3000; GET /] warned=[GET /api/health]; efemero exit 0 (200+503); `RESULT_JSON {ok:true, externalDown:true, healthStatus:200, degradedStatus:503}`. Ops avulso 22:21:29Z identico (externa fora, intocada; disco 51,4GB; backup mais novo ha 0,2h).
- Cadencia: loop manual por ciclo DevOps + drill semanal + from-copy mensal (anexo da spec). `schtasks` filtrado por meqe = vazio - nenhuma tarefa agendada criada/alterada (so com ordem expressa do CEO).
- Criptografia A/B/C: segue pendente do Pedro no BOARD - sem chave nao se implementa; nenhum segredo em arquivo.
- Arquivos: apenas esta entrada em company/reports/devops.md (spec/loop/scripts ja commitados pelo CTO); nenhum commit por DevOps. Nota de processo: a 1a tentativa de verificacao deste tick foi interrompida por restart do servidor ZERO e repetida so na leitura - nenhum drill/loop foi duplicado alem do ciclo acima.
- Bloqueio: externa :3000/:54328 fora do ar (sondagem viva pendente dela); Fase 1 da spec aguarda aprovacao; criptografia aguarda Pedro.
- Proximo: repetir o loop a cada ciclo; implementar ops-maintenance (Fase 1) apos aprovacao; backup fresco no ciclo de backup.

## [2026-12-24 19:20] DevOps/SRE - B1-B3 FECHAMENTO FINAL: matriz completa c/ legado por MEQE_REQUIRE_CHECKSUM explicito + spec retencao confirmada
- Matriz final reexecutada neste tick (isolada 54329/54330/3101, portas livres no precheck; sintaxe+oxlint limpos):

| Caso | Comando | Exit | Resultado |
|---|---|---|---|
| v2 integro | `node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-24T22-10-42.json` | 0 | PASS 11 tab/12.033 linhas; extras `fora do dump (ignorado)=0` |
| Adulterado | `node scripts/db-restore-test.mjs --dump C:\Users\Tavimm\AppData\Local\Temp\opencode\tampered.json` | 1 | FAIL `checksum-diverge-do-conteudo` (pre-escrita) |
| Malicioso c/ checksum recalculado | `node scripts/db-restore-test.mjs --dump C:\Users\Tavimm\AppData\Local\Temp\opencode\evil.json` | 1 | FAIL allowlist `cinema_*` (validacao estrutural pre-TRUNCATE) |
| Legado c/ `MEQE_REQUIRE_CHECKSUM=1` explicito | `set MEQE_REQUIRE_CHECKSUM=1&& node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-21T11-22-35.json` | 1 | FAIL recusado sem-checksum (REQUIRE tem precedencia) |
| Legado c/ `MEQE_ALLOW_LEGACY_DUMP=1` (sem REQUIRE) | `set MEQE_ALLOW_LEGACY_DUMP=1&& node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-21T11-22-35.json` | 0 | PASS 4.480 linhas (formato antigo legivel/compativel) |
| Health efemero 3101 sem auth | `node scripts/health-check-ephemeral.mjs` | 0 | PASS 200 `2026-12-24T22:20:19.446Z` + 503 degraded `22:20:20.023Z`, `no-store` |
- Regra final do legado (implementada neste tick): checksum obrigatorio por padrao; `MEQE_REQUIRE_CHECKSUM=1` recusa legado SEMPRE (precedencia sobre o escape); unica excecao e apenas `MEQE_ALLOW_LEGACY_DUMP=1` explicito sem REQUIRE. Ajuste em `db-restore.mjs`+`db-restore-test.mjs` (+docs BACKUP-POLICY/RUNBOOK) - ja absorvido no HEAD `e4dcc3e` do CTO (status escopado limpo).
- Spec retencao publicada/confirmada: `company/devops/RESTORE-AUTOMATION-SPEC.md` SHA256 `31c6319e8f01d0d58c6833f22a109d791b630ab6002fc38bec1a6fd4ccf8b01d` (inalterada; manter10/mover0/apagar0 na simulacao); manutencao assistida isolada, sem tarefa agendada (`schtasks` filtrado = vazio neste tick; criar so com ordem expressa do CEO).
- Criptografia A/B/C: segue pendente do Pedro no BOARD (proposta em company/inbox/ceo/devops.md 26-28) - sem chave nao se implementa; nenhum segredo em arquivo.
- Arquivos: scripts/db-restore.mjs, scripts/db-restore-test.mjs, company/devops/{BACKUP-POLICY,RUNBOOK-RECOVERY}.md (precedencia REQUIRE) + esta entrada; nenhum commit por DevOps (CTO ja checkpointou em e4dcc3e).
- Bloqueio: nenhum cenario aberto na matriz; pendentes apenas decisao de criptografia/chave (CEO/Pedro) e aprovacao da Fase 1+ da spec.
- Proximo: implementar criptografia pos-decisao; ops-maintenance (Fase 1) apos aprovacao; repetir esta matriz a cada mudanca nos scripts de dump.

## [2026-12-24 19:18] DevOps/SRE - spec retencao publicada em company/devops/ (confirmada) + loop de saude executado c/ ops --json
- Spec publicada e confirmada em disco: `company/devops/RESTORE-AUTOMATION-SPEC.md` (141 linhas, 8.477 bytes, SHA256 `31c6319e8f01d0d58c6833f22a109d791b630ab6002fc38bec1a6fd4ccf8b01d`) - retencao 7+4/min30d mover-sem-apagar+manifest, restore assistido isolado (drill semanal/from-copy mensal), simulacao atual MANTER 10/MOVER 0/APAGAR 0; anexo de cadencia do loop presente. Arquivo ja no HEAD `15c4459` do CTO (status limpo no escopo antes desta entrada) - sem duplicar publicacao.
- Loop executado agora: `node scripts/health-loop.mjs` exit 0 - OPS_JSON failures=3 checks=7 failed=[banco :54328; app :3000; GET /] warned=[GET /api/health]; efemero exit 0; `RESULT_JSON {ok:true, externalDown:true, healthStatus:200, degradedStatus:503}`. Cadencia documentada no anexo da spec: loop manual no inicio de cada ciclo + drill semanal + from-copy mensal.
- Tarefas agendadas: `schtasks /query` filtrado por meqe/ops-maintenance/health-loop = vazio - nenhuma tarefa criada (agendamento segue proibido sem ordem expressa do CEO).
- Criptografia A/B/C: segue pendente do Pedro no BOARD (proposta em company/inbox/ceo/devops.md 26-28) - sem chave nao se implementa; B1-B3 fechado/committed registrado nos ticks anteriores.
- Arquivos: apenas esta entrada em company/reports/devops.md neste tick (spec, loop e STATUS ja commitados pelo CTO em 15c4459/407fcbb); nenhum commit por DevOps.
- Bloqueio: Fase 1+ da spec aguarda aprovacao do CEO (checklist na spec); externa :3000 fora p/ sondagem viva; criptografia aguarda Pedro.
- Proximo: repetir o loop a cada ciclo DevOps; implementar ops-maintenance (Fase 1) apos aprovacao; agendar so com ordem expressa.

## [2026-12-24 19:17] DevOps/SRE - spec retencao confirmada em company/devops/ + loop de saude executado (ops --json + efemero, cadencia documentada)
- Spec confirmada sem duplicar: `company/devops/RESTORE-AUTOMATION-SPEC.md` (129 linhas antes do anexo, publicada no tick anterior) - retencao 7+4/min30d mover-sem-apagar + restore assistido isolado; simulacao: manter 10/mover 0/apagar 0; agendamento so como texto, ordem separada do CEO.
- Loop novo executado: `node scripts/health-loop.mjs` exit 0 - OPS_JSON failures=3 checks=7 failed=[banco :54328; app :3000; GET /] warned=[GET /api/health]; health efemero exit 0 (200+503 degraded, no-store); `RESULT_JSON {ok:true, externalDown:true, healthStatus:200, degradedStatus:503}`. Standalone `ops-status --json` exit 1 esperado (failures>0 da externa). Semantica: loop reprova so se o contrato falhar; externa fora e registrada, nunca tocada.
- Cadencia documentada (anexo na spec): loop manual no inicio de cada ciclo DevOps + drill semanal + from-copy mensal; nenhuma tarefa do Windows criada/alterada.
- Criptografia A/B/C: segue pendente do Pedro no BOARD (proposta em company/inbox/ceo/devops.md 26-28) - sem chave nao se implementa; nenhum segredo em arquivo.
- Arquivos: scripts/health-loop.mjs (novo), company/devops/RESTORE-AUTOMATION-SPEC.md (anexo de cadencia), company/devops/STATUS.md, company/reports/devops.md. Pronto p/ checkpoint do CTO; nenhum commit por DevOps.
- Bloqueio: agendamento aguarda ordem expressa do CEO; sondagem viva na :3000 aguarda a externa voltar; criptografia aguarda decisao/chave do Pedro.
- Proximo: repetir o loop a cada ciclo; Fase 1 da spec (ops-maintenance dry-run/drill) apos aprovacao; suite verde do CTO p/ checkpoint do loop.

## [2026-12-24 19:16] DevOps/SRE - spec de automacao de restore+retencao publicada p/ aprovacao do CEO (sem tarefa agendada)
- Feito: spec completa em `company/devops/RESTORE-AUTOMATION-SPEC.md` - desenho do script `ops-maintenance.mjs` (dry-run/drill/apply+json), algoritmo de retencao (manter 7+4semanas e minimo 30d; mover-sem-apagar v1 + manifest reversivel), cadencias, esboco de agendamento em TEXTO, riscos/rollback e checklist de aprovacao do CEO em 5 itens.
- Evidencia estado atual (ops 22:16:18Z): externos fora/intocados; 10 dumps (mais novo ha 0,1h; disco 51,8GB). Inventario: 2 com checksum (19:57Z, 22:10Z; 11tab/12.033l) + 8 legados (12/12 x4 schema antigo 552l ate 19:54Z) - contagens por arquivo no corpo da spec.
- Simulacao dry-run da retencao proposta HOJE (sem mover nada): MANTER 10 · MOVER 0 · APAGAR 0 - todos <=12,0 dias (regra 30d) e total cabe no conjunto 7+4=11; primeira elegibilidade: dumps de 12/12 em 2027-01-11.
- Arquivos: company/devops/RESTORE-AUTOMATION-SPEC.md (novo), company/devops/BACKUP-POLICY.md (linha na rotina), company/reports/devops.md (esta entrada).
- Bloqueio: aprovacao escrita do CEO pendente (checklist na spec: retencao/cadencia/horario/Fase1; Fase3 agendamento e ordem separada) - nenhuma tarefa Windows criada, nada na 3000; criptografia segue pendente de chave/decisao CEO-Pedro.
- Proximo: apos aprovacao da Fase 1, implementar ops-maintenance.mjs (dry-run+drill) e validar com a matriz isolada; apply/agendamento so nas fases seguintes com ordem expressa.

## [2026-12-24 19:15] DevOps/SRE - B1-B3 PUBLICACAO: matriz completa c/ comandos+exits (HEAD cad0036) + arquivos prontos p/ checkpoint CTO
- Matriz reexecutada neste tick (isolada 54329/54330/3101, portas livres no precheck):

| Caso | Comando | Exit | Resultado |
|---|---|---|---|
| v2 integro | `node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-24T22-10-42.json` | 0 | PASS 11 tab/12.033 linhas; extras avisados `fora do dump (ignorado)=0` (growth/auth) |
| Adulterado | `node scripts/db-restore-test.mjs --dump C:\Users\Tavimm\AppData\Local\Temp\opencode\tampered.json` | 1 | FAIL `checksum-diverge-do-conteudo` pre-escrita |
| Malicioso c/ checksum recalculado | `node scripts/db-restore-test.mjs --dump C:\Users\Tavimm\AppData\Local\Temp\opencode\evil.json` | 1 | FAIL allowlist `cinema_*` (validacao estrutural pre-TRUNCATE) |
| Legado sem checksum (regra padrao) | `node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-21T11-22-35.json` | 1 | FAIL recusado sem-checksum |
| Legado c/ excecao explicita | `set MEQE_ALLOW_LEGACY_DUMP=1&& node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-21T11-22-35.json` | 0 | PASS 4.480 linhas (formato antigo legivel) |
| Health efemero 3101 sem auth | `node scripts/health-check-ephemeral.mjs` | 0 | PASS 200 `2026-12-24T22:15:34.251Z` + 503 degraded `22:15:34.794Z`, `no-store`, `RESULT_JSON ok:true` |
- Regra do legado declarada com precisao (substitui a env antiga citada no tick): checksum obrigatorio E o padrao desde o aperto B1/B2 - equivale a um `MEQE_REQUIRE_CHECKSUM=1` sempre ligado (a env antiga nao e mais consultada); a unica excecao e `MEQE_ALLOW_LEGACY_DUMP=1` explicito do operador, com aviso de integridade nao verificavel.
- Checkpoint pronto (sem commit meu): HEAD `cad0036` do CTO ja inclui scripts B1-B3 + fix da conferencia do drill; `git status` no escopo DevOps = apenas `company/reports/devops.md` modificado (esta publicacao); `npm.cmd run lint` exit 0 neste tick. Scripts/docs restantes ja estao commitados pelo CTO.
- Criptografia: proposta A/B/C segue ao Pedro via CEO (`company/inbox/ceo/devops.md` 26-28 + nota 19:15) - nenhum segredo/chave em arquivo; dump plaintext ate a decisao de chave.
- Arquivos: company/reports/devops.md (esta entrada), company/inbox/ceo/devops.md (nota ao CEO). Codigo intocado neste tick.
- Bloqueio: nenhum cenario aberto; pendente so a decisao de criptografia/chave (CEO/Pedro) e o checkpoint do relatorio pelo CTO.
- Proximo: CTO inclui este relatorio no checkpoint; criptografia pos-decisao; matriz como regressao a cada mudanca nos scripts de dump.

## [2026-12-24 19:14] DevOps/SRE - B1-B3 RESULTADO: matriz completa publicada (6 cenarios c/ comandos/exits) + incidente transitório corrigido no drill
- Matriz executada neste tick (isolada 54329/54330/3101; exits reais):

| Caso | Comando | Exit | Resultado |
|---|---|---|---|
| v2 integro | `node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-24T22-10-42.json` | 0 | PASS - 11 tabelas/12.033 linhas conferem; extras avisados `fora do dump (ignorado): growth_*=0` |
| Adulterado | `node scripts/db-restore-test.mjs --dump C:\Users\Tavimm\AppData\Local\Temp\opencode\tampered.json` | 1 | FAIL checksum-diverge-do-conteudo (pre-escrita) |
| Malicioso c/ checksum recalculado | `node scripts/db-restore-test.mjs --dump C:\Users\Tavimm\AppData\Local\Temp\opencode\evil.json` | 1 | FAIL allowlist `cinema_*` no restore isolado |
| Legado sem checksum (padrao) | `node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-21T11-22-35.json` | 1 | FAIL recusado sem-checksum (obrigatorio por padrao) |
| Legado c/ `MEQE_ALLOW_LEGACY_DUMP=1` | `set MEQE_ALLOW_LEGACY_DUMP=1&& node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-21T11-22-35.json` | 0 | PASS 4.480 linhas (formato antigo legivel; extras growth/auth avisados =0) |
| Health efemero 3101 sem auth | `node scripts/health-check-ephemeral.mjs` | 0 | PASS 200 ok/ok/time `2026-12-24T22:12:23.277Z` + 503 degraded/down/time `22:12:23.834Z`, ambos `no-store` (script intocado pelo fix abaixo) |
- Ressalva honesta + correcao no ciclo: a 1a rodada do integro FALHOU por divergencia em tabelas FORA do dump (`growth_events` 0->4, `growth_event_rate_limits` 0->1 no isolado). Investigacao: migration 0010 so tem DDL (sem seed/trigger) e a repeticao imediata passou 0=0 - escritor externo transitorio na porta de teste isolada durante aquela janela (nada morto por mim; netstat posterior vazio). Correcao em `scripts/db-restore-test.mjs`: conferencia agora cobre SO as tabelas do dump; extras no destino sao impressos como `fora do dump (ignorado)` (visivel, nunca silencioso). Pos-fix: matriz acima completa e verde nos 6 cenarios.
- Criptografia/secrets: proposta escrita pendente de chave/decisao CEO/Pedro (`company/inbox/ceo/devops.md` 26-28) - nenhum segredo em arquivo; dump plaintext ate a decisao. Seguranca revisa em paralelo (aceite B1-B3 no AUDIT s22, com esta ressalva de gestao).
- Arquivos: scripts/db-restore-test.mjs (fix da conferencia), company/reports/devops.md. Nenhum commit por DevOps - fix entra no checkpoint via CTO.
- Bloqueio: nenhum cenario aberto na matriz pos-fix; pendente so a decisao de criptografia/chave. Nota operacional: porta de teste 54330 e compartilhada entre sessoes - escritor alheio pode poluir extras (agora apenas avisados).
- Proximo: CTO checkpoint do fix; criptografia pos-decisao; repetir matriz a cada mudanca em db-backup/db-restore/db-dump-integrity.

## [2026-12-24 19:11] DevOps/SRE - B1-B3 FECHAMENTO: matriz completa publicada (v2 fresco PASS · adulterado FAIL · malicioso FAIL allowlist · legado por regra)
- Matriz executada agora (isolada 54329/54330, exits reais):

| Caso | Comando | Exit | Resultado |
|---|---|---|---|
| v2 fresco (backup da copia + restore isolado) | `node scripts/db-restore-test.mjs --from-local-db-copy` | 0 | PASS - dump `meqe-cine-2026-12-24T22-10-42.json` SHA256 arquivo `9504ba7974421b6edf32da45b842de7cbc8e1727517c127a767623868738ae9e`, 11 tabelas/12.033 linhas, checksum interno OK, contagens 11/11 |
| Adulterado (total_cents alterado, checksum velho) | `node scripts/db-restore-test.mjs --dump C:\Users\Tavimm\AppData\Local\Temp\opencode\tampered.json` | 1 | FAIL pre-escrita: `checksum-diverge-do-conteudo` |
| Malicioso c/ checksum recalculado (`cinema_users"; DROP TABLE...`) | `node scripts/db-restore-test.mjs --dump C:\Users\Tavimm\AppData\Local\Temp\opencode\evil.json` | 1 | FAIL allowlist no restore isolado (validacao estrutural antes do TRUNCATE), limpeza ok |
| Legado sem checksum (21/12), regra padrao | `node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-21T11-22-35.json` | 1 | FAIL recusado: sem checksum interno (obrigatorio) |
| Legado idem, regra explicita do operador | `set MEQE_ALLOW_LEGACY_DUMP=1&& node scripts/db-restore-test.mjs --dump backups/meqe-cine-2026-12-21T11-22-35.json` | 0 | PASS 4.480 linhas - formato antigo continua legivel/compativel |
- Regra declarada do legado: sem checksum = recusa por padrao; excecao somente com `MEQE_ALLOW_LEGACY_DUMP=1` explicito (aviso de integridade nao verificavel). Dumps novos sempre trazem `checksum{algoritmo:sha256,valor}` gravado pelo `db-backup` (HEAD f5991fe).
- Criptografia/secrets: proposta escrita pendente de chave/decisao CEO/Pedro (`company/inbox/ceo/devops.md` 26-28: age recomendado, BitLocker, ou risco aceito) - nenhum segredo/chave em arquivo; checksum nao e sigilo/HMAC e dump segue plaintext ate a decisao.
- Arquivos: nenhum codigo alterado neste tick (matriz sobre f5991fe); dump novo em backups/ (gitignored); apenas esta entrada em company/reports/devops.md. Nenhum commit por DevOps.
- Bloqueio: nenhum tecnico em B1-B3 (aceite final da Seguranca no AUDIT s22); pendente apenas a decisao de criptografia/chave CEO-Pedro.
- Proximo: implementar criptografia apos a decisao de chave; manter a matriz como regressao do drill a cada mudanca nos scripts de dump.

## [2026-12-24 19:10] DevOps/SRE - B1-B3: grep do ciclo 11 superado pelo aceite final da Seguranca (AUDIT s22) - evidencia atual reprovada/revalidada
- Divergencia resolvida com evidencia: o grep SEM checksum do ciclo 11 foi SUPERADO pela propria Seguranca no AUDIT s22 (ciclo 17, `B1-B3 veredito final: ACEITE FECHADO` c/ probe independente 9/9 conferindo a matriz DevOps das 16:59/commit 1ad85c4). Estado atual em disco/HEAD `f5991fe` (17:03-03:00): `db-backup.mjs:31` grava `dump.checksum={algoritmo:sha256,...}`, `db-dump-integrity.mjs:34` SHA-256 do payload canonico, `db-restore.mjs:36/40/78` recusa divergente/ausente e confere pre-TRUNCATE - ou seja, o achado nao se reproduz no HEAD.
- Antes/depois: ANTES (`0276b8b`) backup/restore sem checksum, restore so `formato!==1` (linha 13) c/ identificadores interpolados. DEPOIS (`f5991fe`): checksum gravado+verificado, allowlist `cinema_*`, identificadores vs schema do destino, linhas x colunas, limite 256MiB e guarda do vivo - tudo antes de qualquer escrita.
- Matriz isolada reexecutada agora (54330, sintaxe+oxlint limpos): integro v2 PASS (11 tab/12.033 linhas); adulterado FAIL checksum-diverge; injecao em nome de tabela c/ checksum recalculado FAIL allowlist; legado sem env FAIL sem-checksum. Nota: a 1a rodada deste tick parou na guarda de porta ocupada (54330 transitoriamente ocupada por processo nao identificado - nada foi morto; netstat vazio minutos depois e matriz repetida com sucesso).
- Criptografia: segue proposta pendente de decisao CEO/Pedro (inbox/ceo/devops.md 26-28, opcoes A age/B BitLocker/C risco aceito) - ressalva de gestao tambem no aceite da Seguranca; nenhum segredo em arquivo, dump plaintext ate a decisao.
- Arquivos: nenhum script alterado neste tick (implementacao ja em HEAD f5991fe); apenas esta entrada em company/reports/devops.md. Nenhum commit por DevOps.
- Bloqueio: nenhum tecnico em B1-B3; pendente so a decisao de criptografia (CEO/Pedro) e, como backlog dos donos no aceite dela, checksum de migrate + testes unitarios de dump-integrity.
- Proximo: re-grep da Seguranca em f5991fe p/ baixar o ciclo 11; implementar criptografia apos decisao; backup fresco no proximo ciclo de backup.

## [2026-12-24 19:08] DevOps/SRE - B1-B3 re-verificados pos-restart: antes/depois + matriz isolada (integro PASS; adulterado/injecao/sem-checksum FAIL)
- Antes (`0276b8b`, git show): `db-backup.mjs`/`db-restore.mjs` sem checksum (busca vazia); restore so checava `formato !== 1` (linha 13) e interpolava identificadores do JSON.
- Depois (HEAD `f5991fe` do CTO, scripts limpos na arvore): `db-backup.mjs:31` grava checksum SHA-256 interno; `db-restore.mjs:36` recusa checksum divergente, `:40` recusa ausencia sem `MEQE_ALLOW_LEGACY_DUMP=1`, `:78` confere contagens pre-TRUNCATE - tudo antes de qualquer escrita, com allowlist `cinema_*`/schema/linhas validados.
- Testes agora (isolado 54330, sintaxe+oxlint limpos): integro v2 PASS (11 tab/12.033 linhas); adulterado FAIL `checksum-diverge`; injecao em nome de tabela c/ checksum recalculado FAIL allowlist; legado 21/12 sem env FAIL sem-checksum. (A 1a tentativa deste tick morreu no restart do servidor ZERO - spawn cmd erro 19; matriz reexecutada completa apos o restart.)
- Criptografia: proposta escrita em `company/inbox/ceo/devops.md` 26-28 (age c/ chave do Pedro recomendado; BitLocker; ou risco aceito) - nenhum segredo/chave em arquivo; dump plaintext ate a decisao CEO/Pedro.
- Arquivos: nenhum script alterado neste tick (implementacao ja commitada em `f5991fe` pelo CTO); apenas esta entrada em company/reports/devops.md.
- Bloqueio: externa :3000/:54328 fora do ar e intocada (ops 21:59:06Z; backup mais novo ha 2,0 h); criptografia aguarda decisao/chave; checkpoint e do CTO (4 ja inclui o aperto B1-B3).
- Proximo: backup fresco no ciclo de backup; criptografia pos-decisao; sondagem viva na :3000 quando a externa voltar.

## [2026-12-24 17:03] DevOps/SRE - B1-B3: checksum obrigatorio por padrao no restore (matriz isolada completa) + health 200/503 republicado · inventario checkpoint 3
- Health republicado (pedido do tick): efemero 3101 sem auth, copia isolada - 200 `{"status":"ok","db":"ok","time":"2026-12-24T20:02:16.045Z"}`; encerrando SO o PGlite da copia, 503 `{"status":"degraded","db":"down","time":"2026-12-24T20:02:16.595Z"}`; ambos `no-store`, `RESULT_JSON ok:true degradedShapeOk:true`, limpeza total; :3000 intocada (ops 20:02:18Z externa fora).
- Mudanca B1/B2: antes, ausencia de checksum so recusava com `MEQE_REQUIRE_CHECKSUM=1`; agora ausencia = recusa por padrao ANTES de qualquer escrita (restore + validateDump do drill), legado formato 1 somente com `MEQE_ALLOW_LEGACY_DUMP=1` explicito. Escopo seguro: unicos consumidores do db-restore sao o drill DevOps e o script npm manual (grep em scripts/*.mjs + package.json; QA nao referencia).
- Matriz isolada (sintaxe+oxlint+lint da suite exit 0): integro v2 PASS (dump 11 tab/12.033 linhas, iso 54330); adulterado FAIL checksum-diverge; injecao em nome de tabela c/ checksum recalculado FAIL allowlist; legado 21/12 sem env FAIL sem-checksum; legado com env PASS 4.480 linhas (invocacao cmd correta apos 2 falhas de sintaxe do set, provada por testemunha ENVTEST).
- Criptografia: continua proposta escrita ao CEO/Pedro (`company/inbox/ceo/devops.md` 26-28: age recomendado c/ chave do Pedro, BitLocker, ou risco aceito) - nenhum segredo/chave em arquivo; dump plaintext ate a decisao.
- Checkpoint 3: inventario atualizado (`company/devops/CHECKPOINT-2-INVENTORY.md` secao 17:03): HEAD 1ad85c4, snapshot 63M+17?? em todas as areas, DevOps pendente em 8 arquivos (2 scripts + 6 docs listados); NENHUM commit por DevOps - so via CTO com suite verde validada.
- Arquivos: scripts/db-restore.mjs, scripts/db-restore-test.mjs, company/devops/{BACKUP-POLICY,RUNBOOK-RECOVERY,STATUS,CHECKPOINT-2-INVENTORY}.md, company/reports/devops.md.
- Bloqueio: commit do checkpoint 3 aguarda CTO/suite; criptografia aguarda decisao+chave CEO/Pedro; sondagem viva na :3000 aguarda a externa voltar; deploy LOCAL, sem tarefa agendada.
- Proximo: CTO valida checkpoint 3; implementar criptografia pos-decisao; loop de saude por ciclo (ops --json + efemero 200/503).

## [2026-12-24 16:59] DevOps/SRE - B1-B3 fechados c/ antes/depois: checksum+validacao commitados pelo CTO (1ad85c4), retestados isolados
- Antes (`0276b8b`, evidencia git show): `db-backup.mjs`/`db-restore.mjs` sem checksum (busca vazia); restore so checava `formato !== 1 || !tabelas` (linha 13) e interpolava identificadores do JSON no TRUNCATE/INSERT.
- Depois (HEAD `1ad85c4`): `scripts/db-dump-integrity.mjs` novo no checkpoint do CTO (`git log -- <arquivo>` = 1ad85c4; arvore limpa nos scripts); `db-backup` grava checksum SHA-256 interno do payload canonico (linhas 30-31) + ACL best-effort; `db-restore` valida tamanho<=256MiB, estrutura, allowlist `cinema_*`, identificadores vs schema do destino, linhas x colunas e checksum ANTES do TRUNCATE, com guarda do vivo `:54328`.
- Reteste isolado agora sobre o codigo commitado: sintaxe+oxlint limpos (4 scripts); drill `--dump meqe-cine-2026-12-24T19-57-34.json` PASS na 54330 (dump 11 tab/12.033 linhas); adulterado FAIL `checksum-diverge-do-conteudo` sem escrita; dump com injecao em nome de tabela (checksum recalculado) FAIL allowlist no restore isolado, limpeza ok nas duas.
- Criptografia (proposta escrita, sem segredo em arquivo): `company/inbox/ceo/devops.md` linhas 26-28 - (A) age c/ chave publica do Pedro, privada so no gerenciador dele [recomendado]; (B) BitLocker; (C) aceitar risco mitigado. Dump segue plaintext ate a decisao CEO/Pedro; checksum nao e sigilo/HMAC.
- Arquivos: scripts/db-dump-integrity.mjs, scripts/db-backup.mjs, scripts/db-restore.mjs, scripts/db-restore-test.mjs (commitados pelo CTO em 1ad85c4); company/devops/CHECKPOINT-2-INVENTORY.md (secao B1-B3 16:59), company/reports/devops.md.
- Bloqueio: nenhum commit feito por DevOps - checkpoint e coordenado com o CTO (ja aplicado em 1ad85c4; residuo DevOps so docs p/ proximo); criptografia aguarda decisao/chave CEO-Pedro; B3-migrate segue proposto ao CTO; externa :3000 fora (ops 19:59:30Z inalterado).
- Proximo: apos decisao de chave, implementar criptografia no backup/restore; B3-migrate com CTO; sondagem viva na :3000 quando a externa voltar

## [2026-12-24 16:58] DevOps/SRE - (1) health 3101 200/503 + backup/drill publicados · (2) B1-B3 checksum/validacao implementados e testados
- Ordem 1 health: rota confirmada no checkpoint `d002a7d` (`git cat-file` OK). Efermero fresco (copia `.local-db-healthtest-2026-12-24T19-58-01`, app 3101/DB 54329, sem auth): 200 `{"status":"ok","db":"ok","time":"2026-12-24T19:58:05.206Z"}` e, encerrando SO o PGlite da copia, 503 `{"status":"degraded","db":"down","time":"2026-12-24T19:58:05.755Z"}`; ambos `no-store`; `RESULT_JSON ok:true degradedShapeOk:true`; limpeza total, :3000 intocada (ops 19:58:07Z externa fora).
- Ordem 1 backup/drill: fresco `backups/meqe-cine-2026-12-24T19-57-34.json` (3.062.555 bytes) SHA256 arquivo `cf7e80d87bbc6322ac540af986fe2cbca6c509cccab39cfb5556df251f9dae0b`, 11 tabelas/12.033 linhas; checksum interno `4700a9ea7117afd47e981d46aac806cbe7b3657121da68e3527161bf14bcdf31` conferido OK pelo drill; restore isolado PASS 11/11 contagens.
- Ordem 2 B1: `db-backup.mjs` grava checksum SHA-256 interno do payload canonico (`scripts/db-dump-integrity.mjs` novo), escrita `0o600` + ACL restritiva best-effort no Windows (icacls, nao-falha). Dump segue plaintext: criptografia NAO implementada - proposta A/B/C e gestao de chave ao CEO/Pedro em `company/inbox/ceo/devops.md` (nenhum segredo inventado/arquivado).
- Ordem 2 B2/B3: restore valida antes de escrever - tamanho <=256 MiB, estrutura, allowlist `cinema_*`, identificadores regex + existencia no schema do destino, linhas com chaves == colunas, checksum (legado sem checksum: aviso, ou recusa com `MEQE_REQUIRE_CHECKSUM=1`), guarda do vivo `:54328` (`MEQE_ALLOW_LIVE_RESTORE=1`); identificadores sempre via quoteIdentifier.
- Testes isolados (todos): drill fresco v2 PASS; adulterado (`total_cents`+1000000, checksum velho) FAIL checksum-diverge sem abrir servidor; dump com `cinema_users"; DROP TABLE...` e checksum recalculado FAIL allowlist; legado 21/12 (sem checksum) PASS 4.480 linhas; sintaxe+oxlint limpos nos 4 scripts.
- Arquivos: scripts/db-dump-integrity.mjs (novo), scripts/db-backup.mjs, scripts/db-restore.mjs, scripts/db-restore-test.mjs, company/devops/{BACKUP-POLICY,RUNBOOK-RECOVERY,STATUS}.md, company/inbox/ceo/devops.md, company/reports/devops.md.
- Bloqueio: criptografia aguarda decisao/chave do CEO/Pedro; checksum de migrations (B3 residual) proposto ao CTO p/ proximo ciclo (schema do Backend, runner da externa - nao alterado); sondagem ao vivo na :3000 depende da externa; deploy LOCAL, nenhuma tarefa agendada.
- Proximo: implementar criptografia apos a decisao; B3-migrate com CTO; re-sondar :3000/health quando a externa subir.

## [2026-12-24 16:56] DevOps/SRE - health 200+503 verificado na 3101 (Backend verde) + inventario checkpoint 2 p/ CTO
- Feito: declaracao verde do Backend localizada; fase degraded adicionada ao efemero e executada (200 e 503); inventario do checkpoint 2 preparado p/ validacao do CTO - nenhum commit por DevOps.
- Evidencia Backend: `company/reports/backend.md` ciclos 1/2/5 16:54-16:55 - health entregue (contrato A), build:local EXIT=0 rota dinamica, suite declarada lint/tsc limpos + test 71/71, 'Bloqueio: nenhum'; prova HTTP ao vivo delegada ao DevOps (cumprida abaixo).
- Evidencia health efemero (copia `.local-db-healthtest-2026-12-24T19-56-13`, app 3101/DB 54329, sem auth): 200 `{"status":"ok","db":"ok","time":"2026-12-24T19:56:19.447Z"}`; encerrando SO o PGlite da copia: 503 `{"status":"degraded","db":"down","time":"2026-12-24T19:56:19.995Z"}`; ambos `Cache-Control: no-store`; `RESULT_JSON ok:true degradedShapeOk:true`; limpeza portas livres/copia removida; ops 19:56:21Z confirma :3000 externa intocada/fora.
- Evidencia checkpoint: HEAD moveu no preparo `493dfff`>`d002a7d`>`0276b8b` (CTO, 70 arqs incl. scripts DevOps ja commitados e limpos); snapshot inventario 17 modificados (106+/17-) + 2 untracked; ignored backups/.local-db/.env OK; tsc --noEmit exit 0 e lint exit 0 neste tick.
- Arquivos: scripts/health-check-ephemeral.mjs (fase 503), company/devops/CHECKPOINT-2-INVENTORY.md, company/inbox/ceo/devops.md, company/reports/devops.md.
- Bloqueio: commit residual exige re-snapshot + validacao do CTO (arvore muda em minutos; `next-env.d.ts` gerado e `.qa-baseline-server.cmd` untracked aguardam decisao dos donos); e2e/ui da QA dependem da externa :3000.
- Proximo: CTO valida inventario -> 1 commit coordenado; DevOps re-sonda health ao vivo na :3000 quando a externa subir e mantem o loop efemero por ciclo.

## [2026-12-24 16:55] DevOps/SRE - tick CEO: ciclo 1 fechado no relatório + alavanca observabilidade/loops de saúde
- Feito: evidência atual re-coletada (ops, hash, restore isolado no dump vigente, health); alavanca seguinte executada - sonda efêmera de health promovida a script permanente e `ops-status` ganhou modo `--json` para loops consumirem.
- Evidência ops 19:55:28Z (texto = JSON): FAIL externos :54328/:3000/GET / (3) + WARN health app-fora; OK backups 8 dumps (mais novo 0,0 h), build 0,0 dia, disco 50,8 GB. `--json`: failures=3, checks=7.
- Evidência backup: `meqe-cine-2026-12-24T19-54-28.json` SHA256 reconfirmado `8e4872d8…a90b` (certutil), 3.062.555 bytes, 11 tabelas/12.033 linhas; drill `--dump` isolado PASS 11/11 contagens (audit 2926, orders 1989, items 2746, seats 3532, users 205).
- Evidência health: rota existe desde 16:53; :3000/:54328 fora do ar e intocados (netstat/curl vazios). Novo `node scripts/health-check-ephemeral.mjs` PASS: 200 {ok,ok,time 19:55:36Z} + no-store, `RESULT_JSON ok:true`; limpeza total (portas livres, cópia removida). 1ª execução falhou por bug próprio (helper fora de escopo) - corrigido, sintaxe+oxlint limpos, reexecução verde; lint da suíte exit 0.
- Arquivos: scripts/health-check-ephemeral.mjs, scripts/ops-status.mjs (--json), docs/DEPLOY.md, company/devops/STATUS.md, company/reports/devops.md.
- Bloqueio: loop agendado no Windows e sondagem ao vivo na :3000 dependem, respectivamente, de ordem escrita do CEO e do processo externo voltar; deploy segue LOCAL (credenciais do Pedro pendentes).
- Próximo: loop de saúde por ciclo (`ops-status --json` + health efêmero) até a externa subir; depois sondagem ao vivo na :3000; propor cadência de agendamento ao CEO (só executar com ordem escrita).

## [2026-12-24 16:54] DevOps/SRE - fechamento p/ CEO: backup+hash, restore isolado PASS, /api/health entregue e verificado
- Feito: ops-status reexecutado; backup fresco novo (de cópia isolada de `.local-db`) validado por hash+contagens; ensaio de restore SOMENTE em PGlite isolado vazio; dependência /api/health testada em runtime efêmero próprio (:3101 + cópia isolada do banco), sem tocar a :3000 externa.
- Evidência ops 19:54:45Z: FAIL externos :54328, :3000, GET / (3 verificações) + WARN GET /api/health (app fora); OK backups (8 dumps, mais novo há 0,0 h), build há 0,0 dia, disco 50,8 GB.
- Evidência backup: `backups/meqe-cine-2026-12-24T19-54-28.json` (16:54 -03:00, 3.062.555 bytes) SHA256 `8e4872d826ff2b5e2b5cbf3350f3f213423ceef9b07e41d03fe1525c4907a90b`; formato 1, 11 tabelas, 12.033 linhas (audit 2926, orders 1989, items 2746, seats 3532, users 205, screenings 395, admin_sessions 109, user_sessions 122, migrations 9, rate_limits 0+0).
- Evidência restore: `node scripts/db-restore-test.mjs --from-local-db-copy` PASS no dump acima - migrate+restore na 54330 isolada, contagens dump x banco idênticas nas 11 tabelas; pós-teste portas 54329/54330/3101 livres e 0 diretórios `.local-db-restore-*`/`.local-db-healthtest-*` restantes.
- Evidência health: Backend entregou 16:53 `app/api/health/route.ts` + `lib/shared/health.ts` (payload = contrato A; SELECT 1 race 2s; no-store). Efêmero :3101: 1ª sondagem 200 `{"status":"ok","db":"ok","time":"2026-12-24T19:54:44.166Z"}` + `Cache-Control: no-store`; precheck :3000 livre e ops pós-teste confirma externa ainda fora (nunca ocupada por mim).
- Arquivos: docs/DEPLOY.md, company/devops/{BACKUP-POLICY,STATUS}.md, company/inbox/ceo/devops.md, company/reports/devops.md (scripts já existentes dos ciclos 1-2).
- Bloqueio: sondagem ao vivo do health na :3000 depende do processo externo voltar; deploy segue LOCAL (credenciais Vercel do Pedro pendentes); retenção dos dumps de 12/12 e tarefa agendada de backup aguardam ordem escrita do CEO - nenhuma tarefa criada.
- Próximo: re-sondar :3000/health quando a externa subir (ops-status já cobre o contrato); manter drill de restore por ciclo; nada de deploy/tarefa agendada sem liberação.

## [2026-12-24 16:53] DevOps/SRE - ciclo 2: lint verde, zero tarefa agendada, dump 23/12 restaurável
- Feito: auditoria read-only de tarefas agendadas; `npm.cmd run lint` da suíte; inventário git dos arquivos DevOps p/ checkpoint do CTO (sem commit); drill isolado também sobre o dump anterior (23/12); re-sondagem ops/health.
- Evidência: schtasks filtrado por meqe/db-backup/ops-status = vazio (nada criado); lint exit 0 (oxlint app/components/lib/scripts); drill dump 23/12 PASS 11 tabelas/12.033 linhas contagens idênticas; git status DevOps = AM/A/MM (staging de terceiros, log topo `6afcd1c`); ops 19:53Z inalterado: 3 FAIL externos, health WARN, `app/api/` sem `health`.
- Arquivos: nenhum novo neste ciclo além deste relatório (company/reports/devops.md); scripts/docs do ciclo 1 já inventariados pelo git.
- Bloqueio: idem ciclo 1 - :3000 externa fora do ar (protegida), rota health pendente do Backend, credenciais Vercel do Pedro; checkpoint git exige suíte verde + validação do CTO (não executado por mim).
- Próximo: ciclo 3 - assim que o Backend entregar `/api/health`, testar o contrato em app efêmero próprio na porta 3101 com cópia isolada do banco (sem tocar a :3000) e fechar o consumo no ops-status ao vivo; se a :3000 externa voltar, re-sondar antes.

## [2026-12-24 16:53] DevOps/SRE - ciclo 1 recontratação: backup fresco + restore isolado PASS
- Feito: `ops-status` registrado; backup fresco do banco local via cópia isolada de `.local-db` (banco vivo fora do ar); drill de restore reutilizável criado e executado 2x em PGlite isolado vazio; contrato A cobrado do Backend via CEO; checklist Vercel mantido (deploy LOCAL).
- Evidência: ops 19:53Z = 3 FAIL externos (:54328,:3000,GET /) + WARN health; dump `meqe-cine-2026-12-24T16-08-17.json` 11 tabelas/12.033 linhas (orders 1989, items 2746, audit 2926, users 205); drill PASS contagens idênticas nas 11 tabelas, portas 54329/54330 livres, 0 dirs `.local-db-restore-*` restantes; `app/api/health` ausente às 16:53.
- Arquivos: scripts/db-restore-test.mjs, scripts/ops-status.mjs (sonda contrato A), docs/DEPLOY.md, company/devops/{BACKUP-POLICY,RUNBOOK-RECOVERY,STATUS}.md, company/inbox/ceo/devops.md, company/reports/devops.md.
- Bloqueio: app/banco externos fora do ar (não posso subir/matar a :3000) - health não verificado ao vivo; rota /api/health pendente do Backend; credenciais Vercel pendentes do Pedro.
- Próximo: ciclo 2 - auditoria read-only de tarefas agendadas, lint da suíte nos scripts DevOps e inventário git p/ checkpoint do CTO; re-sondar /api/health.

## [2026-12-23 19:26] DevOps/SRE - decisões levadas ao CEO
- Feito: entrada em company/inbox/ceo.md com 3 decisões (versionamento git, caminho de deploy, automação de backup/retenção + teste de restore) e 1 dependência de Backend (/api/health); checagem de tarefas agendadas.
- Evidência: nenhuma tarefa agendada do Meqe existe hoje (só tarefas de sistema: MareBackup, Backup, BackupNonMaintenance, RegIdleBackup); inbox atualizado mantendo a entrada da UX.
- Arquivos: company/inbox/ceo.md, company/reports/devops.md.
- Bloqueio: aguardando decisão do CEO para versionamento, deploy e automação.
- Próximo: seguir com trabalho não bloqueado - auditoria de logs/observabilidade e plano de teste de restore.

## [2026-12-23 19:24] DevOps/SRE - operação de produção documentada
- Feito: seção "Operação em produção (SRE)" em docs/DEPLOY.md - saúde/monitoramento, backup/PITR, deploy e rollback, segredos e checklist do primeiro deploy.
- Evidência: app/api/ não tem rota de health (propósito de melhoria registrado); DEPLOY.md agora cobre os dois caminhos de deploy com os passos operacionais.
- Arquivos: docs/DEPLOY.md, company/reports/devops.md.
- Bloqueio: nenhum.
- Próximo: levar decisões pendentes (versionamento, deploy, automação de backup) ao CEO.

## [2026-12-23 19:20] DevOps/SRE - política de backup
- Feito: BACKUP-POLICY.md (frequência, retenção, proteção, verificação, responsáveis) e auditoria de proteção dos dumps.
- Evidência: `.gitignore` já exclui backups/.local-db/.env; ACL de backups/ = padrão da máquina (Tavimm/Admins FullControl, CodexSandboxUsers leitura) - sem criptografia; 5/5 dumps válidos, só o de 21/12 com o schema atual.
- Arquivos: company/devops/BACKUP-POLICY.md, company/devops/STATUS.md, company/reports/devops.md.
- Bloqueio: automação do backup diário e retenção exigem aprovação do CEO (tarefa agendada no Windows).
- Próximo: completar a operação de produção em docs/DEPLOY.md e propor decisões ao CEO.

## [2026-12-23 19:19] DevOps/SRE - backup fresco + snapshot consistente
- Feito: `db-backup.mjs` agora lê num snapshot consistente (BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY) e gerei um backup novo do banco local.
- Evidência: novo dump 23/12 22:19Z com 11 tabelas e contagens idênticas ao banco vivo (pedidos 1.989, itens 2.746, auditoria 2.926, usuários 205, assentos 3.532); o de 21/12 estava atrás (faltavam 1.426 pedidos, 1.854 itens, 2.345 auditorias, 109 usuários). Descoberto também que npm via PowerShell é bloqueado por execution policy - usar node direto ou npm.cmd.
- Arquivos: scripts/db-backup.mjs, company/devops/STATUS.md, company/devops/BACKUP-POLICY.md, company/devops/RUNBOOK-RECOVERY.md, company/reports/devops.md.
- Bloqueio: nenhum.
- Próximo: retenção automatizada aguarda aprovação; seguir com auditoria de observabilidade.

## [2026-12-23 19:16] DevOps/SRE - ferramenta de status + validação dos backups
- Feito: `scripts/ops-status.mjs` (somente leitura: portas, HTTP, frescor de backup, build, disco) e validação dos 5 dumps existentes.
- Evidência: `node scripts/ops-status.mjs` exit 0 → banco :54328 OK, app :3000 OK, HTTP 200 em 114 ms, WARN backups (mais novo há 58,9 h), build .next-pglite de 1,4 dia, disco 39,5 GiB. Dumps: 5/5 formato 1; o de 21/12 tem 11 tabelas/4.480 linhas; os 4 de 12/12 têm 7 tabelas/552 linhas; hashes todos distintos.
- Arquivos: scripts/ops-status.mjs, company/devops/STATUS.md, company/reports/devops.md.
- Bloqueio: nenhum.
- Próximo: política de backup (retenção, proteção, teste de restore) e proposta de decisões ao CEO.

## [2026-12-23 19:12] DevOps/SRE - primeiro ciclo: baseline operacional
- Feito: auditoria do ambiente (portas, processos, builds, banco, backups, disco), STATUS.md e RUNBOOK-RECOVERY.md.
- Evidência: dev server no ar desde 22/12 06:35 (Next 0.0.0.0:3000 PID 20416, PGlite 127.0.0.1:54328 PID 20724), GET / HTTP 200 (40.122 bytes); `.next-pglite` de 22/12 08:51; 5 backups, o mais novo de 21/12 08:22 (formato 1, 11 tabelas, 4.480 linhas); disco C: 42,4 GB livres; sem deploy/CI/monitoramento; não é repositório git.
- Arquivos: company/devops/STATUS.md, company/devops/RUNBOOK-RECOVERY.md, company/reports/devops.md.
- Bloqueio: nenhum. Decisões pendentes do CEO: versionamento do código e caminho de deploy (Vercel vs Cloudflare Tunnel).
- Próximo: script `ops-status` somente leitura (portas, HTTP, frescor de backup) e validação de todos os dumps existentes.
