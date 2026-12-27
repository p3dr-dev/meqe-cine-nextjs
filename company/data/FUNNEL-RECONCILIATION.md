# Reconciliação do funil P0-1 (GT-DA-01/02) - eventos x pedidos (RF-6)

Dono: Head de Dados/Analytics (dados) · Área: company/data/ · Status: DEFINIDA em 2026-12-24; GT-BE-01 entregue no código (migration 0010 + POST /api/eventos 204-always, 24/12 ~16:57) e GT-FE-07 completo no código - falta a validação E2E da QA (Baseline Nível A, §7) para a reconciliação ter janela válida. **DEFINIÇÃO FECHADA por Dados em 2026-12-24** - pronta para executar na janela estendida da QA (§6) e, pós-go-live real, para a baseline Nível B gated em tráfego real (§7).
Fontes normativas: spec P0-1 (RF-6 linha 31, CA-4), docs/growth/MEASUREMENT-SPEC.md (reconciliação >5%), docs/growth/EVENT-CONTRACT.md (contrato do painel), company/data/G01-VALIDATION.md (plano de validação do endpoint).

## 1. Definições canônicas

- eventos (E) = COUNT(*) em cinema_growth_events com name = 'reservation_created' e created_at na janela. Eventos com is_test=true (coluna server-side da migration 0010, RF-7) ficam FORA de E e são contados à parte (FUNNEL_EVENTOS_TESTE_EXCLUIDOS no script). O evento dispara no sucesso da criação da pré-reserva (CheckoutForm, EVENT-CONTRACT), ou seja, no hold criado - NÃO no pagamento.
- pedidos (P) = COUNT(*) em cinema_orders com created_at na janela, qualquer status no momento da leitura (held/paid/expired/cancelled): o par do evento é o pedido CRIADO, não o pago. Até o item P1 source/is_test aterrissar (cinema_orders ainda sem a coluna - é outro is_test, no pedido), P conta todos os pedidos criados; quando o P1 entrar, P também exclui is_test e os dois lados ficam simétricos.
- Janela (America/Sao_Paulo): [início, início + intervalo), início à meia-noite SP. Formas padrão: dia SP, últimos 7 dias, semana seg-dom. Os dois lados usam o MESMO relógio (created_at) e a mesma janela - paid_at/checked_in_at nunca entram aqui.
- diff = E - P. diffPct = ABS(diff) / P * 100. Denominador = pedidos (a verdade operacional); evento sem pedido correspondente e pedido sem evento contam nos dois sentidos dentro do diff líquido - por isso o diagnóstico (§4) abre por dia antes de culpar o agregado.
- Casos-limite: P=0 e E=0 => diffPct 0 (aceite trivial da janela vazia). P=0 e E>0 => alerta (diffPct tratado como 100): evento órfão em janela sem nenhum pedido é falha de tracking ou de escrita, nunca silêncio.
- Volume baixo: com P < 20 na janela, o percentual é volátil (1 evento em 10 pedidos = 10%). Publicar sempre E, P e diffPct juntos e marcar volume_baixo; a marca não suprime o alerta, só impede ler ruído de contagem pequena como tendência.

## 2. Regra de alerta RF-6 (aceite)

- diffPct <= 5% => reconciliação aceita (CA-4 da spec P0-1).
- diffPct > 5% => ALERTA RF-6 no painel + incidente registrado por Dados (mesmo regime do §9 do METRICS: divergência não é arredondamento). O número do funil não é publishado como oficial enquanto o alerta estiver aberto; publica-se E, P, diffPct e o estado do incidente.
- A_métrica oficial do funil (conversão entre etapas) só vale com reconciliação aceita na mesma janela.
- Vigência: a reconciliação só vale para janelas posteriores à ativação da instrumentação (primeiro evento registrado/go-live). Janela anterior ao go-live tem diff estrutural (pedidos históricos sem eventos) e NÃO é alerta RF-6: o script responde FUNNEL_JANELA_PRE_GO_LIVE (exit 2) e, com zero eventos na tabela, FUNNEL_SEM_EVENTOS (exit 2).

## 3. SQL canônica

Parâmetros: $1 = início da janela (meia-noite SP, ex. '2026-12-24T00:00:00-03:00'); $2 = dias.

Por dia e total (série diária da reconciliação):
SELECT to_char(d.dia AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD') AS data,
  (SELECT COUNT(*) FROM cinema_growth_events e WHERE e.name='reservation_created' AND e.created_at>=d.dia AND e.created_at<d.dia+INTERVAL '1 day') AS eventos,
  (SELECT COUNT(*) FROM cinema_orders o WHERE o.created_at>=d.dia AND o.created_at<d.dia+INTERVAL '1 day') AS pedidos
FROM generate_series($1::timestamptz, $1::timestamptz + make_interval(days=>$2::int) - INTERVAL '1 day', INTERVAL '1 day') AS d(dia) ORDER BY d.dia;

Totais da janela = soma da série (conferir com as contagens diretas sobre [$$1, $$1+intervalo) antes de publicar). Com a coluna is_test presente (migration 0010), o sub-select de eventos ganha AND NOT e.is_test (o script detecta a coluna).

## 4. Diagnóstico quando RF-6 alerta (ordem de checagem)

1. Por dia: o desvio concentra em dias/horas específicos (deploy, outage) ou é uniforme?
2. Tracking ausente em algum caminho de criação (checkout novo, bilheteria/admin, retry que cria pedido sem disparar evento)?
3. Duplicidade: mesmo sucesso disparando 2x (multi-aba sem session_id anônimo - decisão aberta G01-VALIDATION item 5)?
4. Perdas conhecidas e quantificáveis: clientes com DoNotTrack=1 (excluídos por desenho, viés documentado), falha de rede no POST do evento, rate-limit descartando rajada legítima.
5. Janela/relógio: evento carimbado por NOW() do servidor no insert vs created_at do pedido - mesmo instante; divergência de borda só afeta virada de dia e some no agregado de 7 dias.
6. Canais sem evento: pedidos criados fora do fluxo web instrumentado (quando source existir - item P1 SOURCE-IS-TEST - segmentar a reconciliação por origem antes de concluir).

## 5. Contrato esperado do painel (Backend/Frontend)

Payload da reconciliação por período (campos do EVENT-CONTRACT + alerta):
reconciliation: { eventsCreated, ordersCreated, diff, diffPct, alert (bool), volumeBaixo (bool), windowStart, windowEnd }
Série diária com os mesmos campos por dia. Sem esses campos, o aceite do GT-DA-01 não é verificável pela API - só pelo SQL do script (§6).

## 6. Automação (GT-DA-01)

- Script: company/data/reconcile-funnel.mjs (cópia do banco, nunca o .local-db vivo; comando no cabeçalho do script).
- Saída: FUNNEL_RESULT com E, P, diff, diffPct (+ volume_baixo quando P<20) e FUNNEL_ACEITE SIM/NAO. Exit 0 = aceite (<=5%); exit 1 = alerta RF-6; exit 2 = pré-condição ausente (tabela cinema_growth_events ainda não existe - GT-BE-01 pendente; nesse caso imprime só pedidos da janela, sem fingir reconciliação).
- Estado em 2026-12-24: executado sobre cópia do `.local-db` => FUNNEL_AGUARDANDO_GT_BE_01 (exit 2; a cópia ainda não tem a migration 0010 aplicada - o serve-local aplica no boot), pedidos_criados=1712 na janela padrão de 7 dias - lado SQL pronto. Em ambiente com 0010 aplicada, as guardas SEM_EVENTOS/PRE_GO_LIVE evitam falso alerta sobre histórico pré-instrumentação.
- Janela QA (execução do Nível A): a próxima baseline da QA abre 3102 estendida (QA_HOLD_MS 30-45 min antes das etapas, anunciada no relatório dela) e o banco .local-db-qa-e2e é recriado pelo serve-local (aplica a 0010 no boot) e limpo ao fim. Procedimento: sondar a 3102; com a janela aberta e após a etapa e2e (compras com o cliente GT-FE-07), copiar .local-db-qa-e2e para snapshot somente-leitura e rodar reconcile-funnel.mjs --db-copy <copia> --dia <dia das compras> --dias 1 (e a janela de 7 dias acumulada quando houver). Aceite: diffPct <= 5%. Eventos de probes avulsos (ex.: varredura CA-3 da Segurança em cópia efêmera própria) NÃO servem: sem compras correspondentes na mesma coorte, o diff é estrutural, não RF-6.
- Timing da janela (conferido no qa-baseline em 2026-12-24): o hold QA_HOLD_MS (30-45 min) vem ANTES das etapas; compras/eventos só aparecem quando o e2e/ui roda (após o hold), e o banco .local-db-qa-e2e é apagado no finally. Captura correta: durante as etapas seguintes ao e2e (ui/responsive, servidor ainda no ar), com UMA QUERY SQL única e somente-leitura na porta do banco de teste (54331) computando eventos e pedidos no mesmo snapshot - nunca robocopy do diretório enquanto o PGlite escreve. Coorte válida = compras pelo fluxo de navegador instrumentado (track.ts/GT-FE-07); pedidos criados só pela harness API do e2e (sem disparo de evento) entram como diff estrutural conhecido até o P1 source/is_test permitir segmentar por origem - rotular antes de declarar alerta RF-6 de produto.

## 7. GT-DA-02 - baseline (gate E-00)

- Nível A (técnico, QA/Dados): compra completa E2E gera checkout_submit + reservation_created e reconciliação <=5% no ambiente isolado. Não é baseline de negócio.
- Nível B (7 dias de tráfego real): após GT-BE-01 + GT-FE-07 no ar em produção, registrar 7 dias seg-dom completos com E, P, diffPct por dia e o veredito RF-6 de cada dia. Só então a baseline do funil existe; antes disso, nenhum experimento E-01..E-03 se mede (EXPERIMENTS.md).
- Registro da baseline (append-only, um bloco por ciclo de 7 dias): janela SP | eventos | pedidos | diffPct | dias em alerta | veredito. Preencher a partir da primeira janela real completa - nunca com dado sintético/e2e.
- Estado dos gates em 2026-12-24 (~17h): GT-BE-01 código FEITO e GT-FE-07 código FEITO (sonda em EXPERIMENTS.md); Nível A pendente de E2E da QA + re-homologação da Segurança; Nível B não iniciado - baseline NÃO fabricada sobre dado sintético.

## 8. Execuções na janela da QA (vereditos)

- **2026-12-24 (janela estendida 3102, timeline completa): FUNNEL_SEM_EVENTOS final.** Capturador somente-leitura armado as 22:24:15Z e sondando a cada ~10s (0 eventos/0 pedidos em todas as leituras); o banco da janela caiu as 22:30:55Z ainda em hold (ECONNREFUSED contínuo dali em diante) e o capturador expirou sem captura as 23:02:17Z (POLLER_TIMEOUT). Sondagem pós-restart (2026-12-25 08:35 SP): health 3102 down, 54331 recusando - a etapa e2e nunca gerou compras nesta janela (o job da baseline também morreu nos restarts). Sem coorte, sem diffPct: veredito honesto publicado também no METRICS §12.
- **2026-12-24 ~19:18 SP (janela estendida 3102 em hold): FUNNEL_SEM_EVENTOS.** Sondagem somente-leitura (transação READ ONLY na 54331, health 200): eventos reservation_created não-teste hoje = 0, is_test = 0, pedidos criados hoje = 0, total de eventos na tabela = 0. Sem coorte, não há diffPct a publicar - veredito honesto desta janela até as etapas gerarem compras. Capturador somente-leitura rearmado em background para capturar HTTP+SQL+RF-6 quando o e2e/ui gerar eventos estáveis (log em temp do operador; se o servidor reiniciar e matá-lo, repetir o armado na próxima baseline).
- **2026-12-24 (execução sobre cópia, emissões sintéticas controladas estilo GT-FE-07): ACEITE SIMULADO diffPct 2,89%.** Cópia do .local-db com a migration 0010 aplicada; coorte 2026-12-22 (692 pedidos criados): emitidos 672 reservation_created não-teste nos timestamps de cada pedido (props screening_id/total_cents), 20 pulados simulando perda/DNT (~2,9%), +4 eventos is_test à parte. Resultado do script: eventos=672 pedidos=692 diff=-20 diffPct=2.89 FUNNEL_ACEITE SIM, com FUNNEL_EVENTOS_TESTE_EXCLUIDOS=4. Veredito de ARITMÉTICA sobre fixture - não é evidência de produção nem do E2E da QA (janela real segue em hold sem dados; o veredito real sai da captura pós-e2e).
