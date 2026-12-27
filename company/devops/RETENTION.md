# Retencao de dumps + manutencao assistida (resumo operacional)

Area: DevOps/SRE · Complementa: RESTORE-AUTOMATION-SPEC.md (desenho completo) e BACKUP-POLICY.md
Estado: spec aprovada no BOARD como plano; **nenhuma tarefa agendada criada** (so com ordem expressa do CEO).

## Frequencia de backup
- Manual por ciclo DevOps ate ordem de agendamento: `node scripts/db-restore-test.mjs --from-local-db-copy`
  (backup fresco de copia isolada + restore isolado) ou `npm run db:backup` com o banco no ar.
- Obrigatorio antes de: migracao de schema, restore, deploy ou mudanca grande.
- Frescor medido por `node scripts/ops-status.mjs` (OK <=24h, WARN <=72h, FAIL acima).

## Retencao alvo
- Manter: 7 dumps diarios mais recentes + o mais novo de cada uma das ultimas 4 semanas
  + **todos** com menos de 30 dias (minimo inegociavel da politica).
- Excedente com >30 dias: MOVER para `backups/arquivo/` com registro em
  `backups/arquivo/manifest.jsonl` - na v1 ninguem apaga dump automaticamente.
- Referencia rapida pedida pelo CEO: janela minima de 30 dias / ~8 dumps correntes.

## Verificacao pre-expurgo (pre-movimento, tudo obrigatorio)
1. Dump candidato tem checksum interno valido (ou legado aceito por regra explicita) e JSON integro.
2. Contagens por tabela >0 nas tabelas de dados e dump mais novo com checksum preservado fora da lista.
3. Drill de restore isolado PASS recente sobre o dump v2 mais novo (nunca no banco vivo).
4. Movimento registrado no manifesto antes/depois; qualquer FAIL aborta a manutencao (nada se move).

## Responsavel
- DevOps/SRE: executa backup/drill, propoe e registra a manutencao (relatorio por ciclo).
- CEO: aprova apply de retencao, cadencia e qualquer tarefa agendada (ordem escrita separada).
- Pedro (fundador): decisao de chave para criptografia A/B/C (BOARD) - sem chave nao se implementa.

## Loop de saude (cadencia documentada, manual por ciclo)
- Inicio de cada ciclo: `node scripts/health-loop.mjs` (= `ops-status --json` + health efemero
  200/503 na 3101 isolada, com auto-limpeza). Exit do loop = saude do contrato; externa fora
  (`:3000`/`:54328`) e registrada como `externalDown`, nunca tocada.
- Semanal: drill de restore do dump v2 mais novo. Mensal: backup fresco da copia + drill completo.

## Custos (medidos 25/12)
- ~3,06 MB por dump atual (11 tabelas/12.033 linhas); 10 dumps = ~10,7 MB; disco livre 50,8 GB.
- Custo de operacao: minutos de CPU local por drill/loop; nenhum servico externo contratado.

## Fora de escopo ate ordem expressa
- Tarefa agendada no Windows (desenho na spec, Fase 3) e delete automatico de dumps.
- Criptografia de dumps: proposta A/B/C pendente de chave do Pedro (sem segredo em arquivo).