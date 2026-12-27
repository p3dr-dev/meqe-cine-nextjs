# Plano executável da sessão visual — Sprint A/B (com a QA, servidor isolado dela)

**Dona do plano:** Head de Design (UX/UI) · **Execução:** QA (runtime isolado dela) com revisão/assinatura da UX · **Data:** 2026-12-24 16:57 · **Despacho/agendamento:** CEO

## Gatilho e pré-condições

1. **Gatilho:** a QA publica a tabela final no topo de company/reports/qa.md (hoje ela segue PARCIAL de 16:55: ui rerun após fix do locator e offline pendentes). Assim que isso acontecer, a UX avisa o CEO e agenda esta sessão — não começar antes, para não medir sobre baseline em rerun.
2. **Ambiente:** o isolado da QA (referência atual dela: app 3102, banco 54331, via scripts/qa-baseline.mjs dela). A UX não sobe servidor nem toca a porta 3000.
3. **Estados preparáveis (QA confirma o método):** código de reserva inválido (UX-08); falha de /api/sessoes (UX-09, método da QA: bloquear rota/offline); ingressos sem ?assentos= (UX-10); sessão com 10+ assentos livres (UX-17); sessão sem nenhuma sessão futura para o vazio (Sprint C UX-20); falha do mapa de assentos ao carregar (Sprint C UX-21).
4. **Estações:** navegador para capturas/teclado; leitor de tela NVDA+Chrome e VoiceOver+Safari para B8–B10; emulador iOS para o zoom do item A6.

## Agenda da sessão (ordem e donos)

| Bloco | Conteúdo | Executor | Evidência |
|---|---|---|---|
| 1 | Revalidar responsive rápido (overflow já exit 0 na baseline parcial) | QA | saída do script |
| 2 | Sprint A 360px (itens 1–6 do sprint-a-visual-checklist.md) | QA captura, UX lê | capturas nomeadas (abaixo) |
| 3 | Sprint A 768px (7–9) e 1280px (10–12) | QA captura, UX lê | capturas |
| 4 | Teclado completo + reduced-motion + matriz de navegadores/zoom iOS (13–15, A6) | QA executa, UX lê | percurso registrado + capturas |
| 5 | Estados Sprint B (B1–B7 do sprint-b-visual-checklist.md) | QA executa, UX lê | capturas/registros por estado |
| 6 | Leitor de tela (B8–B10: cópia, navegação, passos) | QA/UX com SR, UX assina | anúncios registrados |
| 7 | Verificação visual dos candidatos Sprint C (UX-20/21/23) no estado real | QA executa, UX lê | capturas dos estados |

Estimativa: 4 blocos de ~40 min (2–4) + estados/SR (5–7) conforme a disponibilidade da QA — é proposta, a QA/CEO ajustam.

## Convenção de evidências

- Nomes: sprintA-360-home-tone1.png, sprintA-360-mapa-legenda.png, sprintB-B5-ingressos-vazio-360.png etc. (largura-rota-estado).
- A QA referencia as evidências no relatório dela (company/reports/qa.md); a UX marca cada linha dos checklists (sprint-a-visual-checklist.md e sprint-b-visual-checklist.md) e assina o fechamento.
- Saída da sessão: tabela final da QA publicada + as duas revisões visuais assinadas (ou defeitos exatos virando ordem do CEO ao Frontend).

## Agendamento (tick CAPTURAS) — 2026-12-24 16:58

- **Gatilho rechecado agora: tabela final da QA AINDA não publicada** (topo do relatório dela segue a baseline PARCIAL de 16:55; ui rerun após o fix do locator, offline e CA-6 pendentes). A sessão **não** começou — agenda fica ARMADA.
- **Janela proposta (combinada via relatórios):** assim que ela publicar, sessão única sobre o servidor isolado **dela** (3102, via qa-baseline dela; nenhum servidor paralelo da UX), em 2 blocos na mesma janela: **Bloco A** — Sprint A (15 itens do sprint-a-visual-checklist.md); **Bloco B** — Sprint B B1–B10 + verificações visuais do Sprint C (UX-20/21/23). A QA registra a janela no relatório dela, o CEO despacha e a UX confirma por inbox/ceo/ux.md, marcando linha a linha os dois checklists.
- **Até o gatilho:** nenhuma captura nova; o único visual já medido permanece o overflow responsive da QA (exit 0).
- **Recheck tick CAPTURAS (16:59):** tabela final segue não publicada (topo da QA inalterado, PARCIAL 16:55). Sonda somente-leitura em 127.0.0.1:3102 respondeu **HTTP 200** (HTML pt-BR, 27435 bytes) — o isolado dela está no ar, mas a sessão **não** foi executada: o gatilho é a publicação da tabela final + janela combinada via relatórios, não a porta aberta. Nenhum servidor paralelo subido pela UX.

## Fora de escopo desta sessão

- Edição de código (Frontend, sob ordem do CEO); reruns de suíte além do necessário aos itens (a baseline final é da QA); qualquer uso da porta 3000.

## Roteiro executável da sessão (runbook) — ARMADA, aguardando a tabela final

**Status rechecado em 2026-12-24 17:01:** tabela final da QA **não publicada** (topo do relatório dela inalterado, PARCIAL 16:55); sonda somente-leitura em 127.0.0.1:3102 agora **ECONNREFUSED** (o isolado dela encerrou a janela anterior — na sonda das 16:59 ele respondia HTTP 200). Ou seja: a sessão roda na **próxima janela que ela abrir**, sem servidor paralelo da UX. Aceites estruturais re-rodados neste tick: check-sprint-b.mjs 20/20 PASS (exit 0); check-sprint-c.mjs 7 PASS / 6 FAIL (gaps UX-20..23, exit 1 esperado).

**Critérios de entrada:** (1) tabela final publicada no topo do relatório da QA; (2) 3102 dela no ar na janela combinada via relatórios; (3) estados preparáveis confirmados por ela (erro de reserva, falha de /api/sessoes, ingressos sem ?assentos=, sessão com 10+ livres; para o Sprint C: zero sessões e falha do mapa).

**Sequência (critério completo em sprint-a-visual-checklist.md e sprint-b-visual-checklist.md):**

1. Setup: QA sobe o isolado; confirmar home carregada em 360/768/1280.
2. Bloco A-360: A1 cartaz tone-1 legível · A2 clique no cartaz abre sessão · A3 contagem sem truncar (normal e .low) · A4 legenda do mapa · A5 pill em /conta, /reserva/[id] e /admin · A6 select/data 16px sem zoom (emulador iOS).
3. Bloco A-768/1280: A7–A9 sem overflow e legendas · A10 título do cartaz antes/depois + moldura · A11 mapa hover/foco · A12 skip link sem contorno.
4. Teclado/movimento/navegadores: A13 percurso Tab completo · A14 reduced-motion mantém foco · A15 Chrome/Firefox/Safari sem controle claro.
5. Bloco B estados: B1 erro da reserva (360+1280) · B2 teclado do erro/retry · B3 programação falhando · B4 retry até a lista voltar · B5 ingressos sem ?assentos= (sem summary) · B6 com assentos (summary aparece) · B7 limite de 10 (11º clique avisa e não muda; remover limpa).
6. Leitor de tela: B8 anúncio de cópia (NVDA+Chrome, VoiceOver+Safari) · B9 aria-current de navegação · B10 aria-current de passos.
7. Verificações Sprint C: UX-20 vazio da programação · UX-21 erro do mapa (falha simulada) · UX-22 fallback anunciado · UX-23 erro de reservas (confirma se há retry).
8. Fechamento: UX marca linha a linha os dois checklists; defeito exato vira ordem do CEO ao Frontend; sem defeito, assinatura visual dos dois checklists.

## Execução da sessão (tick CAPTURAS pós-tabela-final) — 2026-12-24 17:02

- **Gatilho ATINGIDO:** a QA publicou a tabela FINAL (relatório dela, 17:01): lint/unit 81/tsc/build exit 0; responsive exit 0 (sem overflow 360/768/1280); offline 4/4 PASS; regressão P0-3 CA-6 6/6 PASS. e2e 215/227 exit 1 (bugs nomeados dela BUG-QA-02 seed e BUG-QA-04 assert CSV legado) e ui-check 1/3 exit 1 (timeout waitForURL 15s + cascata exclusão HTTP 401; BUG-QA-03 com fix parcial — a strict violation do locator sumiu).
- **Janela dela FECHADA:** a própria QA registra "Janela 3102: FECHADA às 17:02" e que ela só abre durante o qa-baseline dela (~135s automatizado, encerra ao fim). Minha sonda somente-leitura neste tick: ECONNREFUSED em 127.0.0.1:3102.
- **Capturas manuais NÃO executadas nesta janela:** sem janela interativa aberta não há sessão manual possível; subir um servidor paralelo meu está vedado pelo tick, e rodar o baseline dela por conta própria só duplicaria a rodada final já executada e fecharia antes de qualquer captura manual.
- **Medido real incorporado (só da tabela final dela):** overflow 360/768/1280 nas páginas ensaiadas (responsive exit 0) e gates lint/unit/tsc/build/offline/CA-6. Todo o resto dos itens A/B (contraste visual em tela, teclado real, reduced-motion, navegadores/zoom iOS, leitor de tela, estados B1–B7 como experiência) segue **pendente** nos checklists.
- **Para executar:** CEO/QA abrirem janela interativa estendida no 3102 dela (isolado dela mantido aberto durante a sessão combinada, via relatórios) **ou** a QA estender o ui-check com capturas automatizadas dos itens A/B (dono: QA). Com qualquer uma das duas, o roteiro acima roda sem retrabalho.
- **Sprint C:** fechado e intocado neste tick (sem defeito novo).

## Combinação de janela com a QA (tick JANELA) — proposta registrada, aguardando despacho

- **Recheck 2026-12-24 18:58:** tabela final da QA publicada (17:01) — gatilho atingido; janela 3102 dela **fechada** (registro dela às 17:02 + sonda somente-leitura agora ECONNREFUSED). Nenhum servidor paralelo subido pela UX.
- **Fato operacional:** hoje a janela dela só existe durante o qa-baseline.mjs dela (~135s automatizado, encerra e limpa ao fim) — insuficiente para as capturas manuais/interativas do runbook (25 itens + teclado + leitor de tela).
- **Combinação proposta via relatórios (aguarda o CEO despachar e a QA confirmar no relatório dela):**
  - **Opção 1 (preferida para a sessão manual):** a QA abre uma janela **interativa estendida** no 3102 dela — isolado dela mantido no ar numa janela combinada (proposta: 30–45 min registrados com data/hora no relatório dela, após OK do CEO). A UX executa o runbook (passos 1–8) dentro dessa janela, sonda HTTP 200 antes de capturar, marca os checklists e a QA encerra/limpa ao fim, como de costume.
  - **Opção 2 (automatizada, cabe nos ~135s):** a QA estende o ui-check/responsive dela com screenshots nomeados dos itens A/B alcançáveis por script durante o baseline; a UX revisa as evidências e assina só o que foi de fato capturado. Teclado completo e leitor de tela seguiriam para a Opção 1.
- **Sinal de disparo:** a QA publica no relatório dela a janela ("janela de capturas: <início>–<fim>, 3102") → CEO confirma → UX executa na hora sobre o 3102 dela (sem servidor paralelo), com evidências sprintA-/sprintB- e fechamento linha a linha dos dois checklists; defeito exato vira ordem do CEO ao Frontend.
- **Até lá:** pendente visual inalterado — medido só o da tabela final dela (overflow responsive exit 0, offline 4/4, CA-6 6/6, lint/unit/tsc/build exit 0; ui 1/3 e e2e 215/227 com falhas nomeadas no board dela, não são PASS de UX).

**Evidências:** nomes no padrão sprintA-<largura>-<rota>-<estado>.png (Sprint B: sprintB-Bx-...); QA referencia no relatório dela; saída da sessão = tabela final dela + checklists assinados ou lista exata de defeitos.

## Tentativa de execução na janela aberta (tick CAPTURAS 3) — browser não anexado

- **Janela dela ABERTA nas sondas:** GET 127.0.0.1:3102 respondeu HTTP 200 (28796 bytes) antes e depois da tentativa — o isolado dela está no ar agora, sem nenhum servidor paralelo meu.
- **Capturas NÃO realizadas:** tools.browser.tabs.open retornou browser.not_attached; confirmação via tabs.list (connected=false, tabs vazias) e nova tentativa também recusada. Pela skill de browser, esta sessão continua sem browser até ele anexar no app desktop. Nenhuma captura ou medição DOM/visual foi feita — nada afirmado como medido por tela.
- **Desbloqueio (um dos dois):** (a) esta sessão UX aberta no desktop app com o browser anexado **durante** uma janela dela no ar; ou (b) a QA estende o ui-check dela com screenshots automatizados na janela dela. Com (a) ou (b), o runbook (passos 1–8) executa sem retrabalho.
- **Sprint C:** fechado e intocado neste tick (sem defeito novo).

## Atualização pós-fix (tick CAPTURAS pós-fix, 19:10)

- A QA registrou a combinação no relatório dela (ciclo 2, 19:10): na próxima baseline, o 3102 abre com QA_HOLD_MS de 30–45 min **antes** das etapas (log JANELA ABERTA/FECHADA com timestamp), propósito capturas/runbook da UX; encerra e limpa ao fim como sempre. Janela **fechada agora** (sonda ECONNREFUSED neste tick).
- Browser desta sessão segue não anexado (tabs.list connected=false rechecado neste tick): capturas manuais continuam **armadas, não executadas** — rodam quando o browser voltar durante uma janela dela aberta.
- Enquanto isso, o executável sem browser avançou: patches exatos do Sprint C (UX-20..23) em sprint-c-patches.md, para a fila pós-M7 do Frontend sob ordem do CEO.

## Sonda datada (tick JANELA) — 2026-12-24 19:12

- **Registro da QA conferido:** no ciclo 2 (19:10) ela registrou a janela estendida — na próxima baseline abre o 3102 com QA_HOLD_MS de 30–45 min **antes** das etapas, com log JANELA ABERTA/FECHADA com timestamp, propósito capturas/runbook da UX; a abertura será anunciada na entrada dessa rodada. Janela **fechada agora** (sonda somente-leitura em 127.0.0.1:3102 = ECONNREFUSED neste tick).
- **Browser desta sessão:** tabs.list connected=false de novo — sem anexar, não há captura manual; uso a evidência automatizada dela sem afirmar PASS visual.
- **Evidência automatizada atualizada dela:** tabela final (responsive exit 0 sem overflow 360/768/1280; offline 4/4; CA-6 6/6; lint/unit/tsc/build exit 0) + ui-only em servidor fresco **40/45, exit 1, 67,2s** (login OK, hipótese de rate-limit refutada, strict locator resolvido). ui segue **não-PASS**; os 5 fails restantes não estão detalhados no trecho publicado dela.
- **Execução:** continua ARMADA para a próxima baseline dela — quando a entrada dessa rodada anunciar JANELA ABERTA, sondar 200 e, havendo browser anexado, rodar os passos 1–8 na hora; sem browser, registrar a sonda datada de novo e ficar com o automatizado dela. Nenhum servidor paralelo meu.

## Sonda datada na janela aberta (tick CAPTURAS JANELA) — 2026-12-24 19:12

- **Janela dela ABERTA agora:** a QA anunciou ANTES de rodar (entrada dela das 19:12) baseline em background com QA_HOLD_MS=1800000 (30 min), logando JANELA ABERTA com timestamp, segurando para UX/Growth/Dados acoplarem; roda e2e→ui→responsive (rerun pós BUG-QA-04) e fecha com limpeza ao fim. Minha sonda somente-leitura neste tick: GET 127.0.0.1:3102 = **HTTP 200 (28796 bytes)**.
- **Browser desta sessão: NÃO anexado** — tabs.list connected=false rechecado neste tick. Capturas manuais **não executadas**; nenhum PASS visual afirmado. Sem servidor paralelo meu.
- **Fechado só o estrutural (como manda o tick sem browser):** check-sprint-b re-rodado = **20/20 PASS, exit 0**; check-sprint-c re-rodado = **7 PASS (cobertos) / 6 FAIL (UX-20 x2, UX-21, UX-22 x2, UX-23)**, exit 1 esperado — patches despachados pelo CEO à fila pós-M7 do Frontend, ainda não aplicados no código conferido.
- **Evidência automatizada em uso (sem afirmar PASS visual):** tabela final dela (responsive exit 0 sem overflow, offline 4/4, CA-6 6/6, gates exit 0; ui/e2e com falhas nomeadas dela) + anúncio da janela; os exits do rerun dentro desta janela serão publicados por ela na próxima entrada dela.
- **Execução quando destravada:** com browser anexado durante uma janela dela aberta, sondar 200 e rodar os passos 1–8 do runbook na hora; sem browser, repetir esta sonda datada a cada tick e ficar com o automatizado dela.


## Janela aprovada (Opção 1, decisão do CEO) — pré-execução registrada

- **Decisão:** Opção 1 aprovada pelo CEO neste tick — a QA abrirá janela interativa estendida (30–45 min) no 3102 dela na próxima baseline, registrada no relatório dela; a UX executa o runbook **dentro** dessa janela. Nenhum servidor paralelo.
- **Recheck 2026-12-24 19:10:** o registro da janela ainda **não** está no topo do relatório da QA (topo segue a tabela FINAL de 17:01, sem agendamento novo); sonda somente-leitura em 127.0.0.1:3102 = **ECONNREFUSED** (a janela que respondia HTTP 200 às 19:09 encerrou — execução da baseline dela, ~135s, não é a janela estendida de capturas).
- **Browser desta sessão:** tabs.list = connected=false (não anexado). Pela skill de browser, capturas só ocorrem com a sessão aberta no app desktop durante a janela.
- **Pronto para executar quando os dois sinais coincidirem:** (1) QA publica a janela estendida no relatório dela e sobe o 3102; (2) browser anexado nesta sessão. Aí, sem retrabalho: sonda 200 → passos 1–8 do runbook → marcação linha a linha dos dois visual-checklists com medido real → defeito exato ao CEO ou assinaturas.
- **Até lá:** nenhuma captura afirmada; medido permanece o da tabela final da QA + scripts estruturais. Sprint C fechado, intocado.

## Sonda datada na janela aberta (tick CAPTURAS JANELA ABERTA) — 2026-12-24 19:14

- **Janela dela aberta:** sonda GET 127.0.0.1:3102 = HTTP 200 (28796 bytes) às 19:14 — janela estendida de 30 min anunciada pela QA às 19:12, em curso. Nenhum servidor paralelo meu.
- **Browser desta sessão: não anexado** — tabs.list connected=false rechecado às 19:14. Capturas manuais do runbook **não executadas**; nenhum PASS visual afirmado.
- **Estrutural re-rodado neste tick:** check-sprint-b 20/20 PASS exit 0; check-sprint-c 8 PASS / 5 FAIL (UX-20 · vazio da programação com role=status | UX-20 · vazio da programação com retry | UX-22 · fallback checkout usa PageLoading | UX-22 · fallback ingressos usa PageLoading | UX-23 · erro de reservas com retry no entorno do alerta) — UX-21 já aplicado pelo Frontend (fora dos FAILs); demais gaps seguem por aplicar na fila pós-M7.
- **Execução quando destravada:** com browser anexado durante uma janela dela aberta, sondar 200 e rodar os passos 1–8 na hora; sem browser, só sonda datada + estrutural + automatizado dela.

## Medido vs pendente (tick pós-janela, sem browser) — 2026-12-24 19:15

- **Janela dela:** sonda GET 127.0.0.1:3102 = HTTP 200 (28796 bytes) às 19:15 — estendida dela aberta; browser desta sessão segue não anexado (tabs.list connected=false rechecado). Capturas manuais ARMADAS e registradas, sem PASS visual afirmado (não é bloqueio de gate: executam quando o browser anexar numa janela dela aberta).
- **Medido (estrutural, re-rodado neste tick):** check-sprint-b 20/20 PASS exit 0; check-sprint-c 12 PASS / 1 FAIL — UX-21, UX-20 (x2) e UX-22 (x2) já aplicados pelo Frontend e verificados por script; resta só UX-23 (retry no erro de reservas) por aplicar na fila pós-M7. Sprint A aprovado não reaberto.
- **Medido (automatizado dela):** tabela final da QA (responsive exit 0 sem overflow 360/768/1280, offline 4/4, CA-6 6/6, lint/unit/tsc/build exit 0; ui/e2e com falhas nomeadas dela).
- **Pendente:** capturas manuais A1–A15/B1–B10, teclado real, reduced-motion, navegadores/zoom iOS, SR (B8–B10), verificações visuais do Sprint C (UX-20/21/22 aplicados a confirmar em tela; UX-23 patch + confirmação); exits do rerun dela nesta janela (próxima entrada dela).

- **Sonda 19:16 (tick CAPTURAS):** 3102 HTTP 200 (janela dela segue aberta); browser desta sessão connected=false rechecado — runbook não executado, sem PASS visual. Estrutural re-rodado: B 20/20 PASS; C 12 PASS / 1 FAIL (só UX-23; patch exato publicado, fila pós-M7). Medido-vs-pendente inalterado desde o tick anterior.

- **Sonda 19:17 (tick checker):** 3102 HTTP 200 (janela dela aberta); browser desta sessão connected=false rechecado — capturas manuais seguem ARMADAS, sem PASS visual. Estrutural: B 20/20 PASS exit 0; C 13/13 PASS exit 0 após correção da janela do checker (âncora accountError; retry a +263 chars; a janela antiga de 900 a partir do alerta genérico ficava a 1447 chars do botão — falso FAIL, medição do Frontend confere). UX-23 aplicado verificado por script; confirmação visual segue pendente da sessão com browser.
- **Sonda 19:18 (tick checker repetido):** 3102 HTTP 200 (janela dela segue aberta); browser connected=false de novo — capturas ARMADAS, sem PASS visual. Estrutural re-rodado: B 20/20 PASS; C 13/13 PASS exit 0 (âncora accountError mantida, UX-23 aplicado segue verificado). Sem mudança desde o tick do checker além desta sonda.
- **Sonda 19:20 (tick CAPTURAS):** 3102 HTTP 200 (janela dela aberta); browser connected=false rechecado — runbook não executado, sem PASS visual. Estrutural re-rodado: B 20/20 PASS; C 13/13 PASS exit 0 (âncora accountError vigente, UX-23 aplicado). Medido segue estrutural/automatizado; capturas rodam quando o browser anexar.
- **Sonda 19:21 (tick fila AUDIT):** 3102 ECONNREFUSED (janela dela encerrou entre 19:20 e 19:21); browser connected=false rechecado — capturas seguem ARMADAS, sem PASS visual. Frente sem browser deste ciclo: revalidação dos próximos itens do AUDIT.md em audit-next.md.
- **Sonda 19:23 (tick JANELA RERUN, pós-restart):** 3102 ECONNREFUSED — a janela estendida anterior (anunciada 19:12, aberta nas sondas 19:12–19:20) morreu no restart e a QA ainda não publicou o fechamento da rodada; browser desta sessão connected=false rechecado. Runbook NÃO executado, sem PASS visual. Estrutural re-rodado: B 20/20 PASS; C 13/13 PASS exit 0. Próxima janela dela (anunciada no relatório dela) + browser anexado = execução na hora.
- **Sonda 08:35 (tick JANELA INVERTIDA):** 3102 ECONNREFUSED — a janela reaberta anunciada pela QA às 19:23 (hold 30min) já encerrou e o fechamento dela com exits do rerun ainda não foi publicado (topo dela segue a entrada das 19:23). Browser: namespace removido do catálogo Code Mode neste runtime (sem ferramenta de browser disponível) — capturas manuais impossíveis aqui, sem PASS visual afirmado. Estrutural re-rodado: A 13/13, B 20/20, C 13/13, todos exit 0. Próxima janela dela (invertida: steps primeiro, hold depois, anunciada no relatório dela) + browser disponível = runbook na hora.
- **Sonda 08:36 (tick JANELA INVERTIDA):** QA anunciou a sequência invertida (relatório dela 08:36: fase A steps e2e->ui->responsive com QA_KEEP_DB=1; fase B hold pós-steps de 30min reabrindo o mesmo banco p/ UX/Growth/Dados). Sonda agora: 3102 ECONNREFUSED (hold da fase B ainda não aberto). Browser: namespace fora do catálogo Code Mode neste runtime — sem ferramenta de browser, capturas manuais não executam aqui e nenhum PASS visual é afirmado. Estrutural re-rodado: A 13/13, B 20/20, C 13/13, todos exit 0. Runbook roda na fase B quando a JANELA ABERTA dela for anunciada e houver browser disponível.
- **Sonda 21:14 (tick CAPTURAS, catalogo testado):** 3102 ECONNREFUSED (janela pos-steps dela ainda não aberta; topo dela segue o anúncio invertido das 08:36, sem entrada de resultados da fase A). Browser testado neste runtime: search namespace browser = 0 itens; tabs.list = Unknown tool browser.tabs.list — catálogo NÃO voltou aqui, capturas impossíveis neste runtime, nenhum PASS visual afirmado. Estrutural re-rodado: A 13/13, B 20/20, C 13/13, todos exit 0.
- **Sonda 21:16 (tick CAPTURAS):** 3102 ECONNREFUSED (hold pós-steps dela ainda não aberto; topo dela segue o anúncio invertido das 08:36, sem resultados da fase A publicados). Browser: search namespace browser = 0 itens neste runtime — sem ferramenta disponível, capturas manuais impossíveis aqui, nenhum PASS visual afirmado. Estrutural re-rodado: A 13/13, B 20/20, C 13/13, todos exit 0.
- **Sonda 20:25 (tick CAPTURAS, catálogo retestado):** 3102 ECONNREFUSED (janela/demo dela fechada agora; topo dela segue o anúncio invertido das 08:36, sem resultados da fase A publicados). Browser RETESTADO via descoberta: search namespace browser = 0 itens neste runtime — o catálogo anunciado não retornou aqui; sem ferramenta de browser disponível, capturas manuais impossíveis neste runtime e nenhum PASS visual afirmado. Estrutural re-rodado: A 13/13, B 20/20, C 13/13, todos exit 0.
- **Sonda 20:26 (tick JANELA INVERTIDA):** 3102 HTTP 200 (31550 bytes) — janela/demo dela aberta agora; browser: search namespace = 0 itens neste runtime (sem ferramenta de browser disponível) — runbook NÃO executado, nenhum PASS visual afirmado. Estrutural re-rodado: A 13/13, B 20/20, C 13/13, todos exit 0. Topo dela segue o anúncio invertido das 08:36, sem resultados da fase A publicados.















