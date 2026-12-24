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
