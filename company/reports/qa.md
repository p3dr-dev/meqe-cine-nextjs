# Relatório - QA

## [2026-12-24 16:55] QA - Ciclo 1 PARCIAL: baseline isolada 3102/54331 executada; regressão P0-3 e offline pendentes de rerun
- Feito: baseline em ambiente isolado próprio (app 3102, banco .local-db-qa-e2e porta 54331; porta 3000 intocada, nada escutando nela ao conferir); criei scripts/qa-baseline.mjs (sobe servidor isolado, roda e2e→ui→responsive, encerra e limpa); parametrizei responsive-check (E2E_BASE_URL) e offline-check (OFFLINE_DB_DIR/OFFLINE_DB_PORT); atualizei qa-report-check.mjs para as expectativas canônicas P0-3/CA-6 (paidTickets/checkedInOrders, CSV 6 colunas, CA-8, resumo); corrigi locator estrito do ui-check (.first()).
- Evidência: tabela parcial abaixo (comando/exit). Backend já expõe paidTickets/checkedInOrders em lib/server/booking.ts:260-378 (rechecagem 16:55); METRICS.md:332 registra divergência SQL=0 pós-entrega (431/861 pagos, 375/750 retirados).
- Arquivos: scripts/qa-baseline.mjs (novo), scripts/qa-report-check.mjs, scripts/ui-check.mjs, scripts/responsive-check.mjs, scripts/offline-check.mjs, company/reports/qa.md (este).
- Bloqueio: nenhum de ambiente. Pendente: rerun offline isolado, rerun qa-report-check CA-6 contra o código novo do Backend e rerun ui após o fix do locator (fechamento da tabela final neste ciclo).
- Próximo: fechar tabela final (offline + CA-1..CA-8 vs canônicos 431/861 e 375/750) e atacar BUG-QA-02 (e2e assume banco populado).

### Tabela parcial da baseline (PARCIAL - 16:55)
| Etapa | Comando | Exit | Evidência |
|---|---|---|---|
| lint | npm.cmd run lint | 0 | oxlint app components lib scripts, sem saída |
| unit | npm.cmd test | 0 | 65/65 pass (3435ms) na minha rodada |
| tsc | npx.cmd tsc --noEmit | 0 | sem saída |
| build | npm.cmd run build:local | 0 | Next 16.5.1 compiled; BUILD_ID b2D5zi8aAfyxQRVQNxs6B |
| relatório v1 | node scripts/qa-report-check.mjs | 1 | 2/4: FAIL ingressos=2 (esperado 4) e CSV idem — pré-fix P0-3 |
| e2e | via qa-baseline (3102/54331) | 1 | 216/227, 11 FAIL em banco novo (ver BUG-QA-02) |
| ui | via qa-baseline (3102/54331) | 1 | 6/7: strict mode violation em 'Pré-reserva criada' (ver BUG-QA-03) |
| responsive | via qa-baseline (3102) | 0 | nenhuma página com overflow (360/768/1280) |
| offline | scripts/offline-check.mjs isolado | — | PENDENTE de rerun com OFFLINE_PORT/DB isolados |
| regressão P0-3 CA-6 | scripts/qa-report-check.mjs v2 | — | PENDENTE de rerun pós-entrega Backend |

## Bug board - QA (aberto em 2026-12-24)
| ID | Severidade | Status | Evidência | Dono / próximo |
|---|---|---|---|---|
| BUG-P0-3 | P0 | Backend entregue no código; regressão QA pendente | booking.ts:260-378 paidTickets/checkedInOrders; METRICS.md:332 divergência pós-entrega = 0 (431/861, 375/750); qa-report-check v1 falhou pré-fix (2 vs 4) | QA roda CA-1..CA-8 neste ciclo |
| BUG-QA-02 | Média | Aberto | e2e 216/227 em banco novo (.local-db-qa-e2e): checks exigem >2 pedidos, CSV>1 linha, pagos>0 e 5 linhas (e2e.mjs:826,1185,1206,1231) | QA: seed próprio ou asserções relativas (ciclo 2) |
| BUG-QA-03 | Média | Fix aplicado, rerun pendente | ui-check 6/7: getByText('Pré-reserva criada') casou 2 elementos (heading + live region sr-only) | QA: .first() aplicado em scripts/ui-check.mjs; rerun no fechamento |
| QAW-01 | Baixa | Em verificação | CTO (reports/cto.md:10): lint exit 0 com 1 warning em qa-report-check.mjs:158 (no-constant-binary-expression) | QA: expressão já limpa; rerun de lint fecha |
| TSC-FE-01 | Alta | RESOLVIDO pelo dono | tsc exit 2 transitório do Frontend já resolvido: evidência QA tsc --noEmit exit 0 (2 rodadas) + CTO 16:53 suite leve verde (tsc/lint exit 0, test 71/71) | — |
