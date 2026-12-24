# Política de Backup - Meqe Cine

Área: DevOps/SRE · Versão 1 · 2026-12-23 · Aprovador: CEO
Complementa: `company/devops/STATUS.md` e `company/devops/RUNBOOK-RECOVERY.md`.

## Objetivo
Garantir que qualquer perda de dados do Meqe Cine seja recuperável com perda máxima conhecida e testada, tanto no banco local (PGlite) quanto em produção (PostgreSQL gerenciado).

## Regras

### Frequência
- **Diário** enquanto houver dados reais no banco local: `npm run db:backup`.
- **Antes de** migração de schema, restore, deploy ou mudança grande: backup novo obrigatório.
- Em produção: backup automático do provedor (Neon/Supabase) **com point-in-time recovery** habilitado quando disponível - o dump lógico não substitui PITR.

### Retenção
- 7 dumps diários + 4 semanais (domingo) + 1 dump por mudança relevante.
- Dumps antigos são movidos para `backups/arquivo`/`backups/old/`, nunca apagados sem registro.
- Retenção mínima de 30 dias para qualquer dump que contenha dados reais.

### Proteção
- `backups/` contém dados pessoais e hashes de senha: nunca versionar (já em `.gitignore`), nunca enviar por e-mail/chat, nunca colar em relatório.
- Cópia externa (quando existir): criptografada e em local controlado pelo fundador.
- Acesso restrito à máquina/ao usuário de operação.

### Verificação
- **Frescor**: checado a cada ciclo - `node scripts/ops-status.mjs` (WARN acima de 24 h, FAIL acima de 72 h).
- **Integridade**: todo dump novo abre como JSON com `formato = 1`, contem o campo `checksum` (SHA-256 do payload canonico, `scripts/db-dump-integrity.mjs`) e so tabelas da allowlist `cinema_*`. O restore verifica estrutura, identificadores contra o schema do destino, linhas x colunas, limite de 256 MiB e checksum **antes** de qualquer TRUNCATE; dumps sem checksum sao recusados por padrao (legado formato 1 antigo so com `MEQE_ALLOW_LEGACY_DUMP=1` explicito do operador e sem `MEQE_REQUIRE_CHECKSUM=1` (precedencia: REQUIRE recusa)). Restore no PGlite vivo local (`:54328`) exige `MEQE_ALLOW_LIVE_RESTORE=1` explicito do operador. Checksum nao e criptografia nem HMAC: quem le o dump pode recalcula-lo - sigilo continua pendente de decisao de chave (CEO/Pedro).
- **Restore testado**: 1x por mês num banco descartável (`.local-db-restore-test-*`, porta de teste), seguindo o runbook; registrar data e resultado no relatório. Comando local: `node scripts/db-restore-test.mjs --from-local-db-copy` (backup da cópia + migrate/restore isolados + conferência de contagens; nunca no banco vivo).
- **Último teste**: 24/12/2026 16:58 (-03:00) PASS - dump fresco com checksum `meqe-cine-2026-12-24T19-57-34.json` (11 tabelas, 12.033 linhas) restaurado isolado; negativos no mesmo ciclo: dump adulterado recusado por checksum, dump com injecao em nome de tabela recusado por allowlist (mesmo com checksum recalculado), legado de 21/12 PASS (4.480 linhas). SHA-256 do arquivo no relatorio DevOps; diretorios de teste sempre removidos.
- Um backup que nunca foi restaurado é considerado **não verificado**.

### Responsabilidade
- DevOps/SRE executa e registra; CEO aprova restore em dados reais; fundador fornece credenciais de produção.
- Incidente de perda de dados: seguir `RUNBOOK-RECOVERY.md` (Cenário B/E) e avisar o CEO.

## Rotina

| Quando | Ação |
|---|---|
| Diário | `npm run db:backup` + validar JSON + conferir `ops-status` |
| Semanal | Cópia protegida do mais recente + limpeza de retenção (após aprovação) |
| Mensal | Teste de restore no banco descartável + registro no relatório |
| Proposta | Automação de drill/retenção (dry-run → assistido → agendado) como spec para aprovação do CEO: `company/devops/RESTORE-AUTOMATION-SPEC.md` - nenhuma tarefa agendada sem ordem escrita |
| Antes de mudança | Backup + validação + (produção) snapshot do provedor |

## Métricas de operação
- Horas desde o último dump (meta: ≤ 24 h).
- Dias desde o último teste de restore (meta: ≤ 31 dias).
- Número de dumps válidos disponíveis (meta: ≥ 5, sendo ≥ 1 recente).

## Limitações atuais
- Os 4 dumps de 12/12 têm schema antigo (7 tabelas); os de 21/12, 23/12 e 24/12 refletem o schema atual (11 tabelas). Em 24/12 há 7 dumps no total (meta >= 5 atingida).
- Não há backup automático agendado ainda - precisa de aprovação para criar tarefa agendada no Windows.
- Não há cópia externa nem criptografia dos dumps hoje.