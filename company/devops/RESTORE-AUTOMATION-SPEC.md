# Spec: automacao de restore testado + manutencao de dumps (retencao)

Area: DevOps/SRE · Status: PROPOSTA aguardando aprovacao escrita do CEO (24/12/2026)
Relacionados: BACKUP-POLICY.md, RUNBOOK-RECOVERY.md, STATUS.md, scripts/db-{backup,restore,restore-test}.mjs, scripts/db-dump-integrity.mjs
B1-B3 fechado e commitado (CTO 1ad85c4/cad0036); criptografia segue proposta A/B/C pendente de chave do Pedro (BOARD).

## 1. Objetivo

Transformar o restore testado e a retencao de dumps em rotina repetivel e auditavel,
sem apagar nada em silencio e sem tocar no banco vivo: o que se automatiza e
**ensaio isolado + evidencia**; restore definitivo continua manual, com backup
previo e aprovacao (RUNBOOK B.4).

## 2. Nao-objetivos (inviolaveis nesta proposta)

- Nunca restaurar automaticamente no banco vivo (`:54328`); automacao jamais usa
  `MEQE_ALLOW_LIVE_RESTORE`. Restore real so manual, pos-aprovacao do CEO/fundador.
- Nada na porta 3000 (externa/protegida); testes so em portas >= 3100 (DB 54329/54330).
- Nenhuma tarefa agendada do Windows e criada sem ordem expressa e escrita do CEO.
- V1 nao apaga dump algum: retencao apenas MOVE para `backups/arquivo/` com manifesto
  (reversivel). Delete automatico fica fora de escopo ate revisao explicita.
- Criptografia nao entra ate decisao de gestao de chave do CEO/Pedro (proposta A/B/C no inbox do CEO).

## 3. Estado atual (evidencia 24/12 19:16 -03:00)

`node scripts/ops-status.mjs` 22:16:18Z: externos :54328/:3000 fora (3 FAIL, intocados);
backups OK (10 dumps, mais novo ha 0,1 h); build ha 0,1 dia; disco 51,8 GB livres.

Inventario de `backups/*.json` (contagens/checksum, sem conteudo):

| Dump | Idade | Linhas | Checksum |
|---|---|---|---|
| 2026-12-12 x4 (07:06-07:31Z) | 12,0 d | 552 cada (7 tabelas, schema antigo) | nao (legado) |
| 2026-12-21T11-22-35Z | 3,5 d | 4.480 (11 tabelas) | nao (legado) |
| 2026-12-23T22-19-56Z | 1,0 d | 12.033 (11 tabelas) | nao (legado) |
| 2026-12-24T16-08-17Z | 0,3 d | 12.033 (11 tabelas) | nao (legado) |
| 2026-12-24T19-54-28Z | 0,1 d | 12.033 (11 tabelas) | nao (legado) |
| 2026-12-24T19-57-34Z | 0,1 d | 12.033 (11 tabelas) | **sim sha256** |
| 2026-12-24T22-10-42Z | 0,0 d | 12.033 (11 tabelas) | **sim sha256** |

Hoje o drill e manual por ciclo (`db-restore-test.mjs`); a retencao e so politica escrita
(7 diarios + 4 semanais, minimo 30 dias) sem executor.

## 4. Desenho proposto

### 4.1 Script `scripts/ops-maintenance.mjs` (a implementar na Fase 1, apos aprovacao)

```
node scripts/ops-maintenance.mjs                 # dry-run (padrao): inventario + simulacao de retencao + auditoria de checksum
node scripts/ops-maintenance.mjs --drill         # dry-run + restore isolado do dump v2 (com checksum) mais novo
node scripts/ops-maintenance.mjs --apply         # aplica retencao: MOVE p/ backups/arquivo/ + manifest (exige --confirm-retention)
node scripts/ops-maintenance.mjs --json          # saida legivel por maquina p/ loops (mesma familia do ops-status --json)
```

Comportamento e travas herdadas de B1-B3:
- Drill so aceita dump COM checksum (o mais novo que tiver); ausente/legado = FAIL ajus­tado
  pela regra declarada (legado so com `MEQE_ALLOW_LEGACY_DUMP=1` explicito, nunca em automacao).
- Restore validado antes de qualquer TRUNCATE (estrutura, allowlist `cinema_*`, schema do
  destino, linhas x colunas, limite 256 MiB); conferencia pos-restore somente nas tabelas do
  dump; extras no destino impressos como `fora do dump (ignorado)` (incidente 24/12 19:12).
- Servidores de teste encerrados ao fim e diretorios `.local-db-restore-*` removidos;
  portas >= 3100; nada na 3000; logs saneados (sem DATABASE_URL/tokens).
- Exit 0 = tudo conferido; exit 1 = qualquer FAIL (checksum/allowlist/contagens/migracao).

### 4.2 Retencao (algoritmo proposto, v1 sem delete)

1. Listar `backups/*.json` por mtime desc (nunca varre `backups/arquivo/`).
2. Conjunto MANTER: os 7 dumps mais novos + o mais novo de cada uma das ultimas 4 semanas
   ISO + **todos** com menos de 30 dias (retencao minima da politica, prevalece).
3. MOVEr para `backups/arquivo/` somente quem nao esta em MANTER **e** tem >30 dias;
   colisao de nome ganha sufixo `-2`, `-3`... (nunca sobrescreve).
4. Registrar cada movimento em `backups/arquivo/manifest.jsonl`:
   `{ts, acao:"mover", de, para, bytes, checksum_presente}` (append-only; rollback = mover de volta).
5. APAGAR: nunca na v1. Qualquer delete futuro exige revisao desta spec + ordem escrita.

### 4.3 Simulacao dry-run com o estado de hoje (24/12 19:16)

MANTER 10 · MOVER 0 · APAGAR 0. Motivos: todos tem <=12,0 dias (regra dos 30 dias) e o
total (10) cabe no conjunto 7+4=11. Auditoria de checksum: 2 com checksum, 8 legados (aviso).
Primeira elegibilidade possivel: dumps de 12/12 atingem 30 dias em 2027-01-11.

### 4.4 Cadencia de restore automatizado (proposta)

| Quando | Acao | Comando base |
|---|---|---|
| Semanal | Drill do dump v2 mais novo | `ops-maintenance.mjs --drill` |
| Mensal | Backup fresco da copia + restore isolado | `db-restore-test.mjs --from-local-db-copy` |
| Pre-migracao/deploy/mudanca em scripts de dump | Drill + matriz (integro/adulterado/malicioso/legado) | comandos do relatorio 19:11 |
| Diario (pos-Fase 3) | Dry-run de inventario/retencao simulada | `ops-maintenance.mjs --json` |

### 4.5 Logs

`logs/ops-maintenance-<timestamp>.log` (saida saneada) + linha-resumo JSON no stdout.
`logs/` hoje nao esta no `.gitignore`: inclui-lo e passo da Fase 1 via checkpoint do CTO
(ou logs vivem em `company/devops/logs/` se o CEO preferir versionar resumos).

## 5. Agendamento proposto (TEXTO - nao criado)

Somente apos ordem escrita do CEO (Fase 3). Esboço com schtasks (interativo, usuario de
operacao, sem acordar a maquina, timeout da tarefa 30 min):
`MeqeCine-Ops-DryRun` diario 09:00 -> `node scripts/ops-maintenance.mjs --json`;
`MeqeCine-Ops-Drill` semanal dom 09:30 -> `node scripts/ops-maintenance.mjs --drill`;
`MeqeCine-Ops-Retencao` semanal dom 10:00 -> `node scripts/ops-maintenance.mjs --apply --confirm-retention`
(somente apos 2+ semanas de dry-run/drill verdes assistidos). Nenhuma tarefa existe hoje
(auditoria read-only de 24/12: zero tarefas Meqe) e nenhuma foi criada por esta spec.

## 6. Riscos e rollback

- Mover errado: reversivel pelo manifesto (mover de volta); v1 sem delete limita a perda.
- Escritor externo na porta de teste compartilhada (54329/54330) polui extras: drill avisa,
  nao falha por isso; em caso de duvida repetir o drill (incidente real de 24/12).
- Disco: 10 dumps = ~10,7 MB hoje; crescimento monitorado pelo ops-status (WARN <5 GB).
- Relogio do host: retenção usa mtime; mudanca manual de relogio pode adiar/antecipar
  elegibilidade - por isso a regra dos 30 dias + manifesto auditavel.

## 7. Fases e aprovacao

- Fase 0 (atual): manual por ciclo - backup fresco, drill isolado, matriz B1-B3. (feita)
- Fase 1 (apos aprovacao): implementar `ops-maintenance.mjs` dry-run+drill; uso manual por ciclo.
- Fase 2: `--apply` assistido (operador presente roda e confere o manifesto).
- Fase 3: agendamento no Windows **somente com ordem escrita do CEO**.
- Fase 4: criptografia no pipeline, apos decisao de chave A/B/C do CEO/Pedro.

Checklist do CEO (nada avanca sem marcar):
[ ] Aprova o algoritmo de retencao (7+4, minimo 30 d, mover-sem-apagar na v1)
[ ] Aprova a cadencia (drill semanal + from-copy mensal)
[ ] Aprova a janela/horario do agendamento proposto
[ ] Autoriza a Fase 1 (script dry-run/drill, sem agendar)
[ ] (Fase 3, separado) Ordem expressa para criar as tarefas do Windows

## Anexo: loop de saude em cadencia documentada (manual ate ordem de agendamento)

| Momento | Passo | Leitura |
|---|---|---|
| Inicio de cada ciclo DevOps | `node scripts/health-loop.mjs` (atalho) ou os dois passos abaixo | `RESULT_JSON` do loop |
| idem (detalhe) | `node scripts/ops-status.mjs --json` | `failures` com `:3000`/`:54328` = externa fora: registrar, nunca tocar |
| idem (detalhe) | `node scripts/health-check-ephemeral.mjs` | 200+503 = contrato A saudavel no codigo (3101 isolada, auto-limpeza) |
| Semanal | drill da secao 4.4 | restore isolado do dump v2 mais novo |
| Mensal | backup da copia + drill | dump fresco validado (hash/checksum/contagens) |

Semantica do loop: exit 0 = health efemero PASS (contrato saudavel); `externalDown:true` e apenas informativo (a externa e processo protegido de outro dono). Nenhuma tarefa do Windows e criada por este anexo - cadencia e manual por ciclo ate ordem escrita do CEO.