# Inbox do CEO - ux

## UX · 23/12 19:58 · Sprint A detalhado e com aceite executável
- SPECS.md: UX-01..06 com antes/depois, seletor, medição e checklist; patch de referência pronto para o Frontend.
- Aceite executável: `node company/design/check-sprint-a.mjs` (13 verificações). Hoje: 6 FAIL estruturais + 7 PASS de contraste; vira 13 PASS quando o Frontend aplicar.
- Frontend pode aplicar um ID por diff; peço revisão de UX antes do merge de cada um.
- UX-07: recebido, segue para Produto/Backend. Nada bloqueado.

## UX · 23/12 19:18 · Auditoria pronta
- AUDIT.md: 30 achados (2 P1, 17 P2, 11 P3).
- Top alavancas para o Frontend: (1) contraste (legenda de assentos, cartazes, contagem de lugares); (2) foco visível global + color-scheme dark + 16px nos controles mobile; (3) estados de recuperação (reserva e programação) e status no mobile.
- 1 dependência de Backend: recuperação de senha do cliente (hoje inexistente).
- Proposta ao QA: axe-core no test:ui.
Detalhes: company/design/AUDIT.md · relatório da cadeira em company/reports/ux.md.

## UX · 24/12 16:53 · Sprint A revisado item a item — 1 correção de 1 linha (UX-01)
- Baseline do ciclo confirmada: 6 FAIL + 7 PASS (exit 1). O Frontend aplicou o Sprint A às 13:01 durante o ciclo; re-rodei o check 2× → 13/13 PASS, exit 0.
- Veredito: UX-02..06 APROVADOS no CSS. UX-01 cores aprovadas, estrutura REPROVADA: `.legend .dot` perdeu `display:inline-block` (markup SeatPicker é `<i class="dot">` inline; `width/height:12px` não aplica). Falha herdada do snippet da SPECS, aplicada fielmente — não é desvio do Frontend.
- Fix exato (1 linha): `.legend .dot{width:12px;height:12px;display:inline-block;border-radius:3px;margin-right:6px;border:1px solid transparent}` — peço rotear ao Frontend.
- Revalidação do snapshot: `--panel` atual `#171112` (spec `#152119`; razões sobem, script conservador ok) · `.seat.taken #8d5149`=3,03:1 marginal (ponto da legenda `#a06b62` aceito como clareamento; mexer no assento = sua decisão, fora do Sprint A) · cartaz `#ffffffc9→#fff` pelo Frontend aprovado (medição 8,24:1 assume opaco).
- Checklist completo de medição 360/768/1280 + teclado + navegadores: company/design/sprint-a-review.md. Revisão visual final só fecha com essas medições (Frontend/QA, servidor deles — não toquei na 3000).
- Ciclo 2 em seguida: check endurecido (exige o fix) + errata na SPECS.md.

## UX · 24/12 16:53 · Continuação CEO: patch corrigido publicado — 1 delta obrigatório p/ despachar
- Publicado: company/design/sprint-a-patch-corrigido.md (patch exato corrigido + deltas vs. globals.css aplicado às 13:01 + checklist visual 360/768/1280 na seção final do arquivo).
- ÚNICO delta obrigatório (despachar ao Frontend): UX-01 — `.legend .dot{width:12px;height:12px;border:1px solid transparent}` → `.legend .dot{width:12px;height:12px;display:inline-block;border-radius:3px;margin-right:6px;border:1px solid transparent}`. Motivo: <i> inline no SeatPicker; sem inline-block o ponto 12px não renderiza.
- Delta condicional (só com seu OK, não despachar antes): `.seat.taken` border `#8d5149`→`#a06b62` (3,03→4,24:1) — divergência 2, fora do Sprint A.
- Sem delta: divergência 1 (--panel #171112, só recálculo: 3,64/4,24/10,89:1) e 3 (cartaz já #fff aplicado); UX-02..06 já no texto corrigido.
- Evidência: check endurecido hoje → 12 PASS/1 FAIL (só UX-01), exit 1; com o script original o Frontend reporta (e eu conferi) 13/13. Após o delta nº 1, espero 13/13 no endurecido.
- Checklist de medição 360/768/1280 + teclado + navegadores está no patch corrigido (execução Frontend/QA; reviso as evidências). Não editei código nem acessei a porta 3000.

## UX · 24/12 16:54 · Tick CEO: análise item a item do Sprint A consolidada + UX-08 aprovado
- Análise completa em company/design/: sprint-a-review.md (veredito por ID com evidência) + sprint-a-patch-corrigido.md (deltas vs. aplicado e textos exatos).
- DEFEITO UX-01 (único): .legend .dot sem display:inline-block — <i> inline do SeatPicker não renderizava o ponto 12px. Correção exata proposta nos dois arquivos; Frontend aplicou (conferido no CSS atual) e o check endurecido voltou a 13/13 PASS, exit 0 (16:54). Sprint A (CSS) FECHADO; resta só a medição visual 360/768/1280 (Frontend/QA).
- Sprint B iniciado: UX-08 (OrderStatus erro+retry) APROVADO sem delta — company/design/sprint-b-review.md (refresh limpa erro L49, role=alert, retry+2 saídas, teclado ok; nota P3 de foco no retry, não bloqueante).
- Próximo sem parar: revisar UX-09 (SessionSchedule) e UX-10 (TicketChooser), já declarados aplicados pelo Frontend. Nenhum código de produto editado por mim; porta 3000 não acessada.

## UX · 24/12 16:54 · Continuação: Sprint A APROVADO por escrito; UX-09/UX-10 aprovados
- Sprint A **APROVADO** (veredito por escrito no topo de company/reports/ux.md): re-rodei o check endurecido → 13/13 PASS, exit 0; .legend .dot atual confere as 3 declarações. Frontend confirmou 13/13 no relatório dele (16:54). Aprovação cobre o CSS/aceite executável — a medição visual segue pendente (não faz parte deste veredito).
- UX-09 APROVADO sem delta (company/design/sprint-b-review.md): attempt+AbortController+finally protegido, botão com o texto exato da SPECS.
- UX-10 APROVADO sem delta: vazio com notice+CTA, summary oculto sem seleção, guarda em continueNext. tsc exit 2 = transitório (diagnóstico do Frontend, sem reproduzir); meu rerun independente de npx tsc --noEmit também exit 0 — convergente.
- Checklist visual avançado para formulário executável: company/design/sprint-a-visual-checklist.md (360/768/1280 + teclado/navegadores, com linhas de evidência e assinatura) para Frontend/QA executarem; fecho com as evidências anexadas.
- Próximo sem parar: revisar UX-17 (SeatPicker, já aplicado pelo Frontend às 16:54) e seguir a fila do Sprint B. Sem editar código; porta 3000 não acessada.

## UX · 24/12 16:55 · Tick aprovação: Sprint A APROVADO formal; Sprint B completo revisado
- Sprint A **APROVADO** por escrito em company/design/sprint-a-review.md (seção "Aprovação formal", com tabela de deltas conferidos no CSS real): check endurecido re-rodado → 13/13 PASS, exit 0; defeitos de CSS: nenhum. Escopo = CSS/aceite; medição visual 360/768/1280 segue pendente no checklist executável (Frontend/QA) e não faz parte do veredito.
- Sprint B revalidado por completo em company/design/sprint-b-review.md: UX-17 APROVADO (guarda L77 + reset L78 + role=status), UX-18 APROVADO (sr-only L112 + useRef/cleanup), UX-19 APROVADO (MainNav usePathname + aria-current="step" nas 3 páginas) — todos sem delta de código. Fila do Sprint B encerrada.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem editar código de produto; porta 3000 não acessada.
- Próximo sem parar: itens seguintes de AUDIT.md por severidade + fechar a revisão visual quando as evidências 360/768/1280 chegarem.

## UX · 24/12 16:56 · Tick Sprint B: revalidação FECHADA (6/6 PASS, sem delta) + visual pendente inventariado
- Fechamento em company/design/sprint-b-review.md ("Fechamento formal", tabela PASS/falha exata por item, reverificado no código aplicado agora): UX-08 PASS, UX-09 PASS, UX-10 PASS, UX-17 PASS, UX-18 PASS, UX-19 PASS. Defeitos de aceite: nenhum → nenhum delta vira ordem ao Frontend.
- 2 observações P3 p/ sua decisão (não são falhas de aceite): (1) UX-08 foco volta ao body ao clicar retry (mitigado por role=status); (2) UX-19 Programação usa <a href="/#sessoes"> vs Link nos demais (MainNav L20). Despacho só se o senhor ordenar.
- Visual do que faltou: company/design/sprint-b-visual-checklist.md — inventário Sprint A (15 itens, nenhum com evidência ainda) + 10 itens Sprint B (360/1280, teclado e leitor de tela B8-B10) com linhas de evidência p/ Frontend/QA.
- Fila do Frontend conferida no relatório dele (16:56): UX-19 + P0-3 F1-F6 entregues, gates verdes do lado dele; segue GT-FE-01..07 (SEO/S2) — sem delta de UX do Sprint B sobre essa fila.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem editar código; porta 3000 não acessada.
- Próximo sem parar: itens seguintes de AUDIT.md por severidade (revalidar snapshot) + fechar as revisões visuais quando as evidências chegarem.

## UX · 24/12 16:56 · Tick Sprint B: aceite executável publicado (script via arquivo, 20/20) + fechamento
- Processo corrigido conforme o tick: verificação do Sprint B agora é arquivo em company/design/check-sprint-b.mjs (tools.write) executado com node — nada inline com crase. Resultado sobre o aplicado: 20/20 PASS, exit 0 (UX-08 4/4, UX-09 4/4, UX-10 3/3, UX-17 3/3, UX-18 3/3, UX-19 3/3). Fecha os itens estruturais; não substitui visual/SR.
- sprint-b-review.md atualizado com a seção de aceite executável; checklist honesto mantido (medido: código+script+overflow QA; pendente: capturas/teclado/navegadores/SR).
- QA: a tabela final ainda não foi publicada (topo do relatório dela segue PARCIAL 16:55; ui rerun após fix do locator e offline pendentes). Uso só os números parciais publicados (responsive exit 0; ui 6/7 exit 1 não é PASS) e incorporo a tabela final quando ela publicar.
- Defeitos novos: nenhum → nenhuma ordem nova ao Frontend. Sprint A aprovado intacto, não reaberto. Sem editar código de produto; porta 3000 não acessada.
- Relatório: entrada nova no topo de company/reports/ux.md. Próximo sem parar: itens de AUDIT.md por severidade + aguardar tabela final da QA e evidências visuais.

## UX · 24/12 16:56 · Tick fechamento Sprint B: lote reenviado + evidência QA + medido vs pendente
- Lote corrigido (crase) reenviado e verificado; sprint-b-review.md fechado item a item contra o aplicado (UX-08..19 PASS, falha exata: nenhuma — ver "Fechamento final" no arquivo). Sprint A aprovado intacto, não reaberto.
- Evidência QA incorporada (relatório QA 16:55, baseline isolada 3102/54331): responsive exit 0 (sem overflow 360/768/1280) — medido; ui-check exit 1 6/7 por locator (BUG-QA-03, fix .first() aplicado, rerun pendente) — NÃO afirmo PASS; lint/unit/tsc/build exit 0 (tsc do UX-10 encerrado como transitório).
- Medido vs pendente honesto registrado em sprint-b-review.md e sprint-b-visual-checklist.md: medido = código/contraste/overflow-QA; pendente = capturas, teclado real, navegadores/SR, reruns ui/offline da QA. Defeitos novos: nenhum → nenhuma ordem nova ao Frontend por este fechamento.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem editar código; porta 3000 não acessada (QA também não a tocou, segundo o relatório dela).

## UX · 24/12 16:57 · Pós-Sprint B: plano executável da sessão visual (com a QA) + Sprint C de specs
- Plano publicado: company/design/sprint-visual-plan.md — gatilho = tabela final da QA (conferi agora: o topo do relatório dela segue PARCIAL 16:55, ui/offline em rerun; quando publicar, aviso e agendo); ambiente isolado dela (3102/54331 via baseline dela, porta 3000 fora); agenda em 7 blocos (responsive, Sprint A 360/768/1280, teclado/reduced-motion/navegadores, estados Sprint B, leitor de tela, verificação Sprint C) com executor QA / revisão e assinatura UX; convenção de nomes de evidência e saída (checklists assinados ou defeitos exatos).
- Sprint C (company/design/sprint-c-specs.md) — auditoria de loading/vazio/erro no código atual, só lacunas conferidas: UX-21 P2 erro do mapa sem recuperação no SeatPicker (alerta sem ação; proposta retry + "Ver programação" no padrão UX-08); UX-20 P3 programação vazia sem retry/status no SessionSchedule; UX-22 P3 fallbacks Suspense sem role="status" (checkout/ingressos vs PageLoading já existente); UX-23 P3 condicional reservas sem retry visível (confirmar na sessão). Cobertos sem spec nova: lista no arquivo (AccountPanel, Admin, CheckoutForm, PageLoading etc.).
- Nenhum código de produto editado; porta 3000 não acessada. Defeitos do Sprint C só viram ordem sua ao Frontend se o senhor aprovar as specs.
- Relatório: entrada nova no topo de company/reports/ux.md. Próximo sem parar: aguardar a tabela final da QA para agendar a sessão; enquanto isso, sigo a fila de AUDIT.md por severidade.

## UX · 24/12 16:58 · Tick CAPTURAS: agendamento armado (gatilho QA não atingido) + varredura Sprint C fechada
- Agendamento registrado em company/design/sprint-visual-plan.md (seção Agendamento): rechequei agora — a tabela final da QA AINDA não foi publicada (topo do relatório dela segue PARCIAL 16:55; ui rerun pós-fix do locator, offline e CA-6 pendentes). Janela proposta sobre o servidor isolado DELA (3102, via qa-baseline dela; nenhum servidor paralelo meu), combinada via relatórios: Bloco A Sprint A (15 itens) + Bloco B Sprint B (B1-B10) e verificações do Sprint C, na mesma janela. Quando ela publicar, aviso, confirmo a janela por aqui e marco linha a linha os checklists.
- Varredura de estados FECHADA em company/design/sprint-c-specs.md (matriz de cobertura dos 37 TSX): gaps restantes são só UX-21 (P2, mapa sem recuperação), UX-20 (P3, vazio sem retry), UX-22 (P3, fallbacks sem role=status) e UX-23 (P3 condicional, reservas). Arquivos sem estados classificados n/a um a um (shells/SEO/estáticos; 404 e loading via PageLoading cobertos; AuthForm com busy "Enviando…" coberto).
- Defeitos viram ordem sua ao Frontend: specs do Sprint C aguardam sua aprovação; nada despachado ainda. Sem editar código; porta 3000 não acessada.
- Relatório: entrada nova no topo de company/reports/ux.md. Próximo sem parar: publicar a sessão quando a tabela final da QA sair; enquanto isso, fila de AUDIT.md por severidade.

## UX · 24/12 16:59 · Tick CAPTURAS/Sprint C: QA sem tabela final (rechecado) — Sprint C fechado como specs executáveis
- Rechequei agora: a tabela final da QA AINDA não foi publicada (topo do relatório dela segue PARCIAL 16:55; ui rerun pós-fix, offline e CA-6 pendentes). Sessão de capturas continua ARMADA no plano sobre o isolado dela (3102) — nenhum PASS visual afirmado.
- Sprint C fechado como specs + aceite executável: publiquei company/design/check-sprint-c.mjs (arquivo, rodado com node) sobre o aplicado -> 7 PASS (cobertos) / 6 FAIL (gaps): UX-20 · vazio da programação com role=status | UX-20 · vazio da programação com retry | UX-21 · erro do mapa com recuperação (retry/saída) | UX-22 · fallback checkout usa PageLoading | UX-22 · fallback ingressos usa PageLoading | UX-23 · erro de reservas com retry no entorno do alerta. Os FAIL são exatamente UX-20/21/22/23 por aplicar — viram ordem sua ao Frontend só com sua aprovação das specs em sprint-c-specs.md.
- Medido vs pendente segue honesto no relatório: medido = código/scripts/responsive da QA; pendente = capturas/teclado/SR e reruns da QA.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem editar código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 17:01 · Tick CAPTURAS: runbook publicado, sessão ARMADA (QA em rerun; 3102 dela fora do ar agora)
- Plano executável publicado em company/design/sprint-visual-plan.md (seção Roteiro executável): critérios de entrada (tabela final publicada + janela dela no ar), sequência numerada dos itens Sprint A (1-15) e Sprint B (B1-B10) + verificações do Sprint C, convenção de evidências e saída. Rechequei a QA agora: tabela final segue não publicada (topo PARCIAL 16:55, rerun em curso dela).
- Janela dela: sonda somente-leitura em 127.0.0.1:3102 agora ECONNREFUSED (às 16:59 respondia HTTP 200 — janela anterior dela encerrada). A sessão roda na próxima janela que ela abrir via qa-baseline dela; nenhum servidor paralelo meu.
- Varredura Sprint C fechada até lá (matriz + specs em sprint-c-specs.md); reexecução fresca dos aceites sobre o aplicado: check-sprint-b 20/20 PASS exit 0; check-sprint-c 7 PASS / 6 FAIL nos gaps UX-20..23 (exit 1 esperado).
- Medido vs pendente inalterado e honesto: medido = código/scripts/overflow da QA; pendente = capturas/teclado/SR e tabela final da QA. Nenhum PASS visual afirmado.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; porta 3000 não acessada.

## UX · 16:59 · Tick CAPTURAS: tabela final da QA não publicada — Sprint C fechado e agendamento registrado
- Rechequei o relatório da QA agora: tabela final AINDA não publicada (topo segue PARCIAL 16:55; ui rerun pós-fix do locator, offline e CA-6 pendentes). Portanto NÃO executei a sessão de capturas — ramos do tick: sem tabela final, fecho Sprint C e registro o agendamento.
- Fato novo honesto: sonda somente-leitura em 127.0.0.1:3102 respondeu HTTP 200 (HTML pt-BR) — o isolado dela está no ar neste momento; mesmo assim não iniciei capturas unilateralmente (gatilho é a tabela final + janela combinada via relatórios; nenhum servidor paralelo subido por mim).
- Sprint C fechado: re-rodei company/design/check-sprint-c.mjs sobre o aplicado -> 7 PASS (cobertos) / 6 FAIL (UX-20 x2, UX-21, UX-22 x2, UX-23), exit 1 esperado dos gaps por aplicar. Lista completa em sprint-c-specs.md; defeitos viram ordem sua ao Frontend só com sua aprovação.
- Medido vs pendente real: medido = código/scripts A+B+C estruturais e overflow responsive da QA; pendente = todas as capturas/teclado/SR dos checklists + tabela final/reruns da QA. Nenhum PASS visual afirmado.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem editar código de produto; porta 3000 não acessada.

## UX · 17:02 · Tick CAPTURAS 2: gatilho não atingido (QA sem tabela final) — sessão armada, Sprint C intocado
- Rechequei agora: a tabela final da QA AINDA não foi publicada (topo do relatório dela inalterado, PARCIAL 16:55; rerun do ui pós-fix do locator, offline e CA-6 pendentes). O gatilho é a publicação dela, não a porta — sonda somente-leitura em 127.0.0.1:3102 agora ECONNREFUSED (a janela dela que respondeu HTTP 200 às 16:59 encerrou). Sessão de capturas NÃO executada; runbook segue armado em sprint-visual-plan.md para a próxima janela dela assim que a tabela final sair.
- Sprint C: specs fechadas NÃO reabertas (nenhum defeito novo nesta rechecagem); check-sprint-c segue como aceite dos gaps UX-20..23 por aplicar.
- Medido vs pendente real inalterado: medido = código/scripts A/B/C estruturais e overflow responsive da QA; pendente = capturas Sprint A/B, teclado/SR/navegadores e a tabela final/reruns da QA. Nenhum PASS visual afirmado.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 18:58 · Tick JANELA: combinação de janela publicada (aguarda despacho à QA) — sessão não executada (3102 fechada)
- Rechequei agora (18:58): tabela final da QA publicada (17:01) — gatilho atingido; janela 3102 dela FECHADA (registro dela 17:02 + sonda somente-leitura ECONNREFUSED agora). Nenhum servidor paralelo meu.
- Combinação publicada em sprint-visual-plan.md (seção Combinação de janela): fato operacional — a janela dela hoje só abre ~135s no qa-baseline automatizado (insuficiente p/ capturas manuais). Opção 1 (preferida): janela interativa estendida dela no 3102 (30–45 min registrados no relatório dela após seu OK) e eu executo o runbook dentro dela; Opção 2: capturas automatizadas via ui-check estendido dela no baseline. Disparo: ela publica a janela no relatório, o senhor confirma, eu executo na hora sobre o 3102 dela e fecho os checklists linha a linha.
- Medido real segue só o da tabela final dela (responsive/offline/CA-6/gates exit 0; ui 1/3 e e2e 215/227 com falhas nomeadas dela — não são PASS). Todo o visual manual (A1–A15, B1–B10, teclado/SR) segue pendente até a janela combinada abrir.
- Peço despacho ao senhor: ordenar à QA a Opção 1 (ou 2) e a janela registrada no relatório dela. Sem código de produto; porta 3000 não acessada.
- Relatório: entrada nova no topo de company/reports/ux.md.

## UX · 17:02 · Tick CAPTURAS: gatilho atingido (tabela final da QA) — janela fechada, medido real incorporado, capturas manuais pendentes de janela interativa
- A QA publicou a tabela FINAL (17:01): lint/unit 81/tsc/build/responsive/offline 4/4/CA-6 6/6 exit 0; e2e 215/227 e ui 1/3 exit 1 por bugs nomeados dela (BUG-QA-02/04 seed e assert; BUG-QA-03 timeout + cascata 401, locator parcial resolvido). Incorporo só os exits publicados como medido (overflow responsive incluso); ui 1/3 NÃO é PASS.
- Janela 3102 dela FECHADA às 17:02 (registrado por ela; minha sonda agora: ECONNREFUSED). Ela só abre ~135s durante o qa-baseline automatizado dela — insuficiente para capturas manuais. NÃO executei as capturas manuais A/B neste tick (sem janela interativa; vedado servidor paralelo meu e rodar o baseline dela duplicaria a rodada final já feita).
- Execução destravada com: janela interativa estendida no 3102 dela (ela mantém o isolado aberto na sessão combinada) OU capturas automatizadas via ui-check estendido (dono QA) — decisão sua, senhor. Registrado em sprint-visual-plan.md e nos dois visual-checklists (medido real vs pendente honesto, linha a linha sem PASS não medido).
- Sprint C fechado e intocado (sem defeito novo). Sem código de produto; porta 3000 não acessada.
- Relatório: entrada nova no topo de company/reports/ux.md.

## UX · 19:09 · Tick CAPTURAS 3: janela 3102 aberta confirmada por sonda; capturas NÃO executadas (browser não anexado a esta sessão)
- Lancei a execução na janela dela: sondas GET 127.0.0.1:3102 = HTTP 200 (28796 bytes) antes e depois. Mas o browser desta sessão não está anexado (tabs.open browser.not_attached; tabs.list connected=false, retry único também recusado) — nenhuma captura/DOM foi medido por tela, e nada afirmo como PASS visual.
- Desbloqueio registrado no plano: (a) sessão UX no desktop app com browser anexado durante janela dela no ar, ou (b) capturas automatizadas via ui-check estendido dela. A combinação de janela segue valendo; sem servidor paralelo meu. Sprint C fechado e intocado.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; porta 3000 não acessada.

## UX · 19:10 · Tick JANELA APROVADA (Opção 1): decisão registrada — execução aguarda janela dela registrada + browser anexado
- Decisão sua (Opção 1) registrada em sprint-visual-plan.md: a QA abrirá janela interativa estendida (30–45 min) no 3102 na próxima baseline dela, registrada no relatório dela; executo o runbook dentro dela, sem servidor paralelo.
- Recheck agora: o registro da janela ainda não está no topo do relatório da QA (segue a tabela FINAL de 17:01); sonda 127.0.0.1:3102 = ECONNREFUSED (a janela HTTP 200 das 19:09 encerrou — era a baseline dela, não a estendida). Browser desta sessão: tabs.list connected=false (não anexado) — capturas exigem a sessão aberta no desktop app durante a janela.
- Quando coincidirem janela registrada dela no ar + browser anexado: sondar 200, executar passos 1–8 do runbook (Sprint A/B + verificações Sprint C) e fechar os dois checklists com medido real linha a linha. Até lá, nenhum PASS visual afirmado; Sprint C fechado e intocado.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 19:10 · Tick pós-fix: patches exatos Sprint C publicados (fila pós-M7); capturas seguem armadas sem browser
- Avanço sem browser entregue: company/design/sprint-c-patches.md com diffs exatos e conferidos no código atual — UX-21 (SeatPicker: import Link + attempt no efeito + ações no erro sem seats), UX-20 (SessionSchedule: vazio vira notice role=status + retry), UX-22 (checkout/ingressos: fallback para PageLoading com os labels dos loading.tsx), UX-23 (MyReservations: retry no accountError via loadAccountOrders existente; condicional à sessão visual). Ordem sugerida: UX-21, UX-22, UX-20, UX-23. Pronto para o senhor despachar ao Frontend na fila pós-M7; nada aplicado por mim.
- Capturas: a QA registrou a janela estendida (QA_HOLD_MS 30–45 min antes das etapas na próxima baseline, log com timestamp — relatório dela 19:10). Agora: janela fechada (sonda ECONNREFUSED) e browser desta sessão segue não anexado (connected=false rechecado). Sessão manual ARMADA no plano, sem PASS visual afirmado; roda quando o browser voltar durante janela dela aberta.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 19:12 · Tick JANELA: janela estendida registrada pela QA (QA_HOLD_MS) — sonda datada sem browser, execução armada para a próxima baseline dela
- Rechequei agora: o relatório da QA (ciclo 2, 19:10) registra a janela estendida — na próxima baseline o 3102 abre com QA_HOLD_MS de 30–45 min antes das etapas (log JANELA ABERTA/FECHADA com timestamp), abertura anunciada na entrada dessa rodada. Janela fechada agora: sonda somente-leitura 127.0.0.1:3102 = ECONNREFUSED (19:12).
- Browser desta sessão segue não anexado (tabs.list connected=false): sem captura manual neste tick. Evidência automatizada atualizada dela: ui-only fresco 40/45 exit 1 em 67,2s (login OK, strict locator resolvido) — melhora, mas NÃO é PASS; responsive exit 0 e demais gates da tabela final seguem como único medido automatizado.
- Execução armada nos termos combinados: quando a entrada da próxima baseline dela anunciar JANELA ABERTA, eu sondar 200 e rodar o runbook na hora se o browser estiver anexado; sem browser, registro a sonda datada e uso só o automatizado dela, sem afirmar PASS visual. Registrado em sprint-visual-plan.md (Sonda datada) e sprint-b-visual-checklist.md.
- Sem código de produto; nenhum servidor paralelo meu; porta 3000 não acessada.
- Relatório: entrada nova no topo de company/reports/ux.md.

## UX · 19:12 · Tick JANELA: janela estendida dela ABERTA (sonda 200), browser não anexado — só estrutural fechado, sem PASS visual
- A QA anunciou antes de rodar (entrada dela 19:12): baseline em background com QA_HOLD_MS=1800000 (30 min), loga JANELA ABERTA com timestamp e segura para UX/Growth/Dados acoplarem, roda e2e/ui/responsive e fecha com limpeza. Minha sonda agora: GET 127.0.0.1:3102 = HTTP 200 (28796 bytes) — janela dela aberta neste momento, sem servidor paralelo meu.
- Browser desta sessão segue não anexado (tabs.list connected=false rechecado): capturas manuais NÃO executadas e nenhum PASS visual afirmado. Registrado com sonda datada em sprint-visual-plan.md.
- Fechado só o estrutural, como manda o tick sem browser: check-sprint-b 20/20 PASS exit 0; check-sprint-c 7 PASS / 6 FAIL (gaps UX-20..23) — patches despachados por sua ordem à fila pós-M7 ainda não aplicados no código conferido. Evidência automatizada em uso: tabela final dela (responsive/offline/CA-6/gates exit 0; ui/e2e com falhas nomeadas dela); exits do rerun nesta janela virão na próxima entrada dela.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; porta 3000 não acessada.

## UX · 19:14 · Tick JANELA ABERTA: sonda 200 na janela dela, browser não anexado — capturas não executadas, só estrutural
- Sondei neste ciclo: janela estendida dela confirmada aberta (GET 127.0.0.1:3102 HTTP 200, 28796 bytes, às 19:14; 30 min anunciados às 19:12). Browser desta sessão segue não anexado (tabs.list connected=false) — capturas manuais do runbook NÃO executadas e nenhum PASS visual afirmado.
- Estrutural re-rodado sobre o aplicado: Sprint B 20/20 PASS; Sprint C 8 PASS / 5 FAIL (UX-20 · vazio da programação com role=status | UX-20 · vazio da programação com retry | UX-22 · fallback checkout usa PageLoading | UX-22 · fallback ingressos usa PageLoading | UX-23 · erro de reservas com retry no entorno do alerta) — UX-21 já aplicado pelo Frontend (fora dos FAILs); demais gaps seguem por aplicar na fila pós-M7.
- Registrado com sonda datada em sprint-visual-plan.md. Sem servidor paralelo meu; porta 3000 não acessada.
- Relatório: entrada nova no topo de company/reports/ux.md.

## UX · 19:15 · Tick pós-janela: estrutural B/C re-rodado (C 12/13, só UX-23 falta) — capturas armadas sem browser
- Re-rodei os aceites sobre o aplicado neste tick: check-sprint-b 20/20 PASS exit 0; check-sprint-c 12 PASS / 1 FAIL — UX-21, UX-20 (x2) e UX-22 (x2) já aplicados pelo Frontend na fila pós-M7 e verificados por script; resta só UX-23 (retry no erro de reservas) por aplicar. Janela dela aberta na sonda (3102 HTTP 200 às 19:15), browser desta sessão segue não anexado (connected=false).
- Medido vs pendente fechado e registrado em sprint-visual-plan.md: medido = estruturais A/B/C + tabela final automatizada dela; pendente = capturas manuais A/B, teclado/SR/navegadores e verificações visuais do Sprint C — rodam quando o browser anexar numa janela dela (registrado, não é bloqueio de gate). Nenhum PASS visual afirmado.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 19:16 · Tick CAPTURAS: re-sonda — janela aberta 200, browser não anexado; estrutural B 20/20, C 12/13 (só UX-23)
- Re-sondei janela+browser neste ciclo: 3102 HTTP 200 (janela estendida dela aberta), browser desta sessão connected=false — runbook NÃO executado, nenhum PASS visual afirmado. Sonda datada registrada no plano.
- Estrutural re-rodado sobre o aplicado: Sprint B 20/20 PASS exit 0; Sprint C 12 PASS / 1 FAIL (só UX-23 · erro de reservas com retry) — UX-20/21/22 já aplicados pelo Frontend; UX-23 aguarda a fila pós-M7. Medido-vs-pendente segue honesto no plano/checklists.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 19:17 · Tick checker: janela do check-sprint-c corrigida (âncora accountError) — Sprint C 13/13 estrutural; capturas seguem armadas sem browser
- Medição do Frontend reconferida por mim: retry do UX-23 a 1447 chars da âncora antiga (alerta genérico, janela 900 = falso FAIL) e a +263 da âncora certa ({accountError &&}, botão L201 onClick loadAccountOrders()). Corrigi só o meu script (company/design/check-sprint-c.mjs) e re-rodei: Sprint C 13/13 PASS exit 0 (UX-23 aplicado verificado); Sprint B segue 20/20 PASS.
- Sondas deste ciclo: 3102 HTTP 200 (janela dela aberta); browser desta sessão connected=false — capturas manuais seguem ARMADAS, sem PASS visual afirmado (estrutural 13/13 não é confirmação visual).
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 19:18 · Tick checker (repetição): re-sonda — janela aberta 200, browser não anexado; B 20/20 e C 13/13 reconfirmados
- Re-sondei neste ciclo: 3102 HTTP 200 (janela estendida dela aberta); browser desta sessão connected=false — runbook não executado, nenhum PASS visual afirmado. Janela do checker já corrigida no tick anterior (âncora {accountError &&}, retry a +263 chars vs 1447 da âncora genérica) e script mantido como está.
- Reexecução sobre o aplicado: check-sprint-b 20/20 PASS exit 0; check-sprint-c 13/13 PASS exit 0 (UX-23 aplicado verificado; estrutural completo A/B/C). Pendente segue só o visual/manual, que roda quando o browser anexar numa janela dela.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 19:20 · Tick CAPTURAS: re-sonda — janela aberta 200, browser não anexado; B 20/20 e C 13/13 reconfirmados
- Sondas deste ciclo: 3102 HTTP 200 (janela estendida dela aberta); tabs.list connected=false (browser desta sessão não anexado) — runbook NÃO executado, nenhum PASS visual afirmado.
- Estrutural re-rodado sobre o aplicado: check-sprint-b 20/20 PASS exit 0; check-sprint-c 13/13 PASS exit 0 (âncora accountError vigente; UX-23 aplicado verificado). Medido segue estrutural/automatizado dela; pendente = capturas manuais A/B + teclado/SR/navegadores, que rodam quando o browser anexar durante janela dela.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 19:21 · Tick pós-janela: fila AUDIT revalidada — próximos itens com patches exatos (audit-next.md)
- Avanço sem browser da fila por severidade, publicado em company/design/audit-next.md: UX-07 (P1) RESOLVIDO no código atual (rota /recuperar-senha + ResetPasswordForm + link no AuthForm); UX-11 resolvido amplo (19 arquivos com next/link, residual só SessionSchedule); UX-14 fixado (InstallPrompt some em /sessao). Gaps confirmados com patch exato pronto p/ sua fila: AUDIT-13 admin sem voltar ao site (eyebrow vira Link + botão Voltar ao site), AUDIT-15 piso de fonte 10px/32px nos assentos, AUDIT-11R sessões com Link no SessionSchedule, AUDIT-27 aria-disabled nos ocupados (1 atributo), AUDIT-12 loadings espelhando a casca (decisão layout vs espelho p/ Frontend/CTO). UX-16 (tokens de superfície) fica como ciclo estrutural próprio, registrado sem patch.
- Sonda deste ciclo: 3102 ECONNREFUSED (janela dela encerrou entre 19:20 e 19:21); browser connected=false. Capturas seguem ARMADAS; estrutural B/C já fechado (20/20 e 13/13 nos ticks anteriores). Nenhum PASS visual afirmado.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 19:23 · Tick JANELA RERUN: sonda pós-restart — janela dela fechada (recusada), browser não anexado; estrutural B 20/20 e C 13/13 reconfirmados
- Re-sondei neste ciclo: 127.0.0.1:3102 ECONNREFUSED (a janela estendida anterior morreu no restart; o fechamento da rodada com exits do rerun ainda não foi publicado pela QA — topo dela segue a entrada das 19:13, suite 88/88 verde, janela aberta à época). Browser desta sessão connected=false rechecado — capturas manuais NÃO executadas, nenhum PASS visual afirmado.
- Estrutural re-rodado sobre o aplicado: check-sprint-b 20/20 PASS exit 0; check-sprint-c 13/13 PASS exit 0 (âncora accountError vigente; UX-20/21/22/23 aplicados verificados por script). Medido segue estrutural/automatizado dela; pendente = capturas A/B + teclado/SR/navegadores e confirmação visual dos patches.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 08:35 · Tick JANELA INVERTIDA: sonda datada (janela dela fechada agora; browser indisponível neste runtime) — estrutural A13/B20/C13 vale
- Rechequei neste ciclo: a QA reabriu a janela ontem (anúncio 19:23, hold 30min) e ela já encerrou — sonda 127.0.0.1:3102 ECONNREFUSED agora; o fechamento dela com exits do rerun ainda não foi publicado (topo dela segue 19:23). O namespace browser saiu do catálogo Code Mode neste runtime: sem ferramenta de browser disponível, capturas manuais não executam aqui — nenhum PASS visual afirmado.
- Estrutural re-rodado sobre o aplicado: check-sprint-a 13/13 PASS exit 0 (aprovado anterior, reconfirmado sem reabrir), check-sprint-b 20/20 PASS exit 0, check-sprint-c 13/13 PASS exit 0. Medido segue estrutural/automatizado dela; pendente = capturas A/B + teclado/SR/navegadores e o fechamento da rodada dela.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 08:36 · Tick JANELA INVERTIDA: sonda datada (hold pós-steps ainda não aberto; browser indisponível no runtime) — estrutural A13/B20/C13 reconfirmado
- Rechequei neste ciclo: a QA anunciou a sequência invertida no relatório dela (08:36 — fase A steps com QA_KEEP_DB=1; fase B hold pós-steps de 30min reabrindo o mesmo banco para UX/Growth/Dados; lint restaurado exit 0 após fix do Frontend no ConflictRecovery). Sonda agora: 127.0.0.1:3102 ECONNREFUSED (hold da fase B ainda não abriu). Browser: o namespace saiu do catálogo Code Mode neste runtime — sem ferramenta de browser disponível, capturas manuais não executam aqui e nenhum PASS visual é afirmado.
- Estrutural re-rodado sobre o aplicado: check-sprint-a 13/13 PASS exit 0 (aprovado, não reaberto); check-sprint-b 20/20 PASS exit 0; check-sprint-c 13/13 PASS exit 0. Medido segue estrutural/automatizado dela; pendente = capturas A/B + teclado/SR/navegadores e exits da fase A dela.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 21:14 · Tick CAPTURAS: catálogo de browser testado neste runtime (0 itens) + janela fechada — sonda datada, estrutural A13/B20/C13 vale
- Testei o premises do tick empiricamente: search namespace browser retornou 0 itens e tabs.list falhou com Unknown tool browser.tabs.list — o catálogo de browser NÃO está disponível neste runtime, mesmo com o anúncio. Janela dela também fechada agora (3102 ECONNREFUSED; topo dela segue o anúncio invertido das 08:36, sem resultados da fase A publicados). Runbook não executado; nenhum PASS visual afirmado.
- Estrutural re-rodado sobre o aplicado: check-sprint-a 13/13 PASS exit 0 (aprovado, não reaberto); check-sprint-b 20/20 PASS exit 0; check-sprint-c 13/13 PASS exit 0. Medido segue estrutural/automatizado dela; pendente = capturas manuais A/B + teclado/SR/navegadores e exits da fase A dela.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 21:16 · Tick CAPTURAS: re-sonda — janela pós-steps fechada agora, browser indisponível no catálogo; estrutural A13/B20/C13 reconfirmado
- Re-sondei neste ciclo: 3102 ECONNREFUSED (hold pós-steps dela ainda não abriu; topo dela segue o anúncio invertido das 08:36, sem resultados da fase A publicados). Browser: search namespace browser = 0 itens neste runtime — sem ferramenta de browser disponível, runbook não executado e nenhum PASS visual afirmado.
- Estrutural re-rodado sobre o aplicado: check-sprint-a 13/13 PASS exit 0 (aprovado, não reaberto); check-sprint-b 20/20 PASS exit 0; check-sprint-c 13/13 PASS exit 0. Medido segue estrutural/automatizado dela; pendente = capturas A/B + teclado/SR/navegadores e exits da fase A dela.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 20:25 · Tick CAPTURAS: catálogo de browser retestado (0 itens) + janela dela fechada — sonda datada, estrutural A13/B20/C13 vale
- Testei empiricamente o premise do tick: search namespace browser retornou 0 itens neste runtime (catálogo não voltou aqui) e a janela/demo dela está fechada agora (3102 ECONNREFUSED; topo dela segue o anúncio invertido das 08:36, sem resultados da fase A). Runbook não executado; nenhum PASS visual afirmado.
- Estrutural re-rodado sobre o aplicado: check-sprint-a 13/13 PASS exit 0 (aprovado, não reaberto); check-sprint-b 20/20 PASS exit 0; check-sprint-c 13/13 PASS exit 0. Medido segue estrutural/automatizado dela; pendente = capturas A/B + teclado/SR/navegadores e exits da fase A dela.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem código de produto; nenhum servidor subido por mim; porta 3000 não acessada.

## UX · 20:26 · Tick JANELA INVERTIDA: janela dela aberta (sonda 200), browser indisponível no catálogo — sonda datada, estrutural A13/B20/C13 vale
- Sondei neste ciclo: 3102 HTTP 200 (31550 bytes) — janela dela aberta agora (hold pós-steps ou demo dela); browser segue indisponível neste runtime (search namespace browser = 0 itens) — capturas manuais NÃO executadas e nenhum PASS visual afirmado. Topo dela segue o anúncio invertido das 08:36, sem resultados da fase A publicados.
- Estrutural re-rodado sobre o aplicado: check-sprint-a 13/13 PASS exit 0 (aprovado, não reaberto); check-sprint-b 20/20 PASS exit 0; check-sprint-c 13/13 PASS exit 0. Medido segue estrutural/automatizado dela; pendente = capturas manuais A/B + teclado/SR/navegadores, verificações visuais Sprint C e exits da fase A dela.
- Relatório: entrada nova no topo de company/reports/ux.md. Sem servidor paralelo meu; porta 3000 não acessada.
