# Revisão UX · Sprint B (estados e semântica) — item a item

**Revisor:** Head de Design (UX/UI) · **Método:** leitura do código atual (somente leitura) × critério de aceite em `SPECS.md` · **Implementação:** Frontend · **Data:** 2026-12-24 16:54

## UX-08 · Erro da reserva com recuperação — `components/OrderStatus.tsx`

**Veredito: APROVADO, sem delta de código.**

| Critério da SPECS | Evidência no código atual | Status |
|---|---|---|
| Estado de erro com retry e duas saídas | L78 `if (error && !order)` → L80 alerta, L82 botão "Tentar novamente", L83/L84 saídas `/reserva` e `/` | ✓ |
| Erro anunciado | L80 `<p className="error" role="alert">` (idem L118 quando já há pedido) | ✓ |
| `refresh()` limpa o erro antes de buscar | L47–49 `refresh`: `setLoading(true); setError('')` antes do `fetch` (L51) | ✓ |
| Tudo alcançável por teclado | `<button type="button">` + dois links reais (L82–84); foco global do Sprint A (UX-02) cobre os três | ✓ |
| Saídas navegáveis | `next/link` (import L3) renderiza `<a>` — equivalente ao `<a>` do snippet da SPECS e consistente com o arquivo | ✓ (melhor que o snippet) |
| Classes existem | `.session-actions`, `.mt-12`, `.error`, `.btn.secondary` presentes em `app/globals.css` | ✓ |
| Sem tela em branco no retry | L77 `loading && !order` → painel `role="status"` "Carregando a reserva…" antes do ramo de erro | ✓ |

**Observação P3 (não bloqueia, fora do aceite):** ao clicar em "Tentar novamente", o botão sai do DOM e o foco volta ao `body`; o ramo seguinte é anunciado via `role="status"` ("Carregando…"), o que mitiga. Melhoria opcional futura: mover o foco para o status ao iniciar o retry. Não vira delta agora.

## UX-09 · Programação com "Tentar novamente" — `components/SessionSchedule.tsx`

**Veredito: APROVADO, sem delta de código.**

| Critério da SPECS | Evidência no código atual | Status |
|---|---|---|
| Falha exibe aviso + botão | Ramo `unavailable`: `.notice[role="status"]` "temporariamente indisponível" + botão "Tentar novamente" | ✓ |
| Clique volta ao carregando e refaz o fetch | `onClick`: `setLoading(true); setUnavailable(false); setAttempt(a => a + 1)` — texto exato da SPECS | ✓ |
| Refetch com AbortController | `useEffect` cria `AbortController` por execução, `fetch(..., signal)`, cleanup `abort()`, dependência `[attempt]` | ✓ |
| Abort não apaga o loading do retry | `.finally(() => { if (!controller.signal.aborted) setLoading(false); })` + `catch` ignora `AbortError` | ✓ |

## UX-10 · Estado vazio da escolha de ingressos — `components/TicketChooser.tsx`

**Veredito: APROVADO, sem delta de código.** (O `tsc exit 2` relatado pelo Frontend foi diagnosticado como transitório de concorrência — sem reproduzir em reruns; meu rerun independente de `npx tsc --noEmit` também saiu **exit 0**. Convergente, sem erro em `TicketChooser`.)

| Critério da SPECS | Evidência no código atual | Status |
|---|---|---|
| Sem `?assentos=`: explicação + CTA | L138–141 `!seats.length` → `.notice` "Nenhum assento foi escolhido para esta sessão." + `Link.btn` `/sessao/${id}/assentos` "Escolher assentos" | ✓ |
| Resumo R$ 0,00 + botão só com seleção (ou ocultos) | Summary (total + Continuar) só renderiza com `seats.length > 0` (L204); sem seleção fica oculto — alternativa aceita pela SPECS | ✓ |
| Defesa extra | `continueNext` mantém guarda `!seats.length → setError(...)` (L108–110) e o botão segue `disabled` sem seleção | ✓ |

## UX-17 · Aviso ao atingir o limite de assentos — `components/SeatPicker.tsx`

**Veredito: APROVADO, sem delta de código.**

| Critério da SPECS | Evidência no código atual | Status |
|---|---|---|
| 11º assento não muda o estado e avisa | L77: `!selected.includes(seat) && selected.length >= MAX_SEATS` → `setLimitHit(true); return;` (antes de tocar `selected`) | ✓ |
| Mensagem anunciada no resumo | L148 `role="status"`: "Limite de 10 assentos. Remova um para escolher outro." | ✓ |
| Toggle válido limpa o aviso | L78 `setLimitHit(false)` no caminho válido do `toggle` | ✓ |

## UX-18 · Anúncio do "copiar código" — `components/OrderStatus.tsx`

**Veredito: APROVADO, sem delta de código.**

| Critério da SPECS | Evidência no código atual | Status |
|---|---|---|
| Texto anunciado ao copiar | L112 `<span className="sr-only" role="status" aria-live="polite">` com "Código da reserva copiado" quando `copied` | ✓ |
| `.sr-only` correto | `app/globals.css`: regra exata da SPECS (1px, clip, nowrap…) | ✓ |
| Timer guardado e limpo (sem vazar) | L35 `copyTimer = useRef`; L42 limpa o anterior antes de cada novo `setTimeout`; cleanup no unmount (L80, `clearTimeout`) | ✓ |

## UX-19 · `aria-current` na navegação e nos passos

**Veredito: APROVADO, sem delta de código.** (`SiteHeader` segue server; novo `components/MainNav.tsx` client recebe props.)

| Critério da SPECS | Evidência no código atual | Status |
|---|---|---|
| Página atual anunciada | `MainNav`: `usePathname` (L12), helpers `current`/`inSection` (L14–16), `aria-current="page"` em Programação, Minhas reservas (+subrotas), Equipe (+subrotas) e conta (L20–28) | ✓ |
| Etapa atual anunciada | `aria-current="step"` único por página: assentos "1" (L93), ingressos "2" (L43), checkout "3" (L36); concluídas sem o atributo | ✓ |
| Visual inalterado | Classes `step active`/`nav-account` pré-existentes; só o atributo foi adicionado | ✓ |

Nota P3 (fora do aceite, não bloqueia): em `MainNav`, Programação usa `<a href="/#sessoes">` enquanto os demais usam `Link` — o snippet da SPECS também era `<a>`; consistência de roteamento é decisão de Frontend/CTO, não desta revisão.

## Fila Sprint B

**Encerrada:** UX-08, UX-09, UX-10, UX-17, UX-18 e UX-19 revisados e aprovados contra as SPECS, sem deltas de código pendentes. Pendente fora do Sprint B: medição visual 360/768/1280 do Sprint A (sprint-a-visual-checklist.md). Próximo ciclo da UX: próximos itens de `AUDIT.md` (priorizar por severidade), sem editar código de produto.

## Fechamento formal do Sprint B — 2026-12-24 16:56 (tick do CEO)

Reverificado contra o código **aplicado agora** (linhas atuais; o relatório do Frontend das 16:56 confirma a fila avançando — UX-19 e P0-3 F1–F6 entregues, gates frescos lint/tsc/check 13/13 do lado dele). Veredito por item, com falha exata quando há:

| Item | PASS/falha exata | Evidência atual |
|---|---|---|
| UX-08 | **PASS** — falha: nenhuma | `OrderStatus`: retry L88, `role="alert"`, `refresh` limpa erro antes do fetch, retry + 2 saídas, loading `role="status"` |
| UX-09 | **PASS** — falha: nenhuma | `SessionSchedule`: `AbortController` L46, `finally` protegido L58, retry L68–69 (`setLoading+setUnavailable(false)+attempt++`), dep `[attempt]` |
| UX-10 | **PASS** — falha: nenhuma | `TicketChooser`: vazio L140–141 (notice+CTA), summary só com `seats.length > 0` L204 |
| UX-17 | **PASS** — falha: nenhuma | `SeatPicker`: guarda L77 (retorna sem mudar estado), reset L78, mensagem `role="status"` L148 |
| UX-18 | **PASS** — falha: nenhuma | `OrderStatus`: `sr-only`+`aria-live` L112, `copyTimer` em `useRef` L35, limpa antes de cada cópia L42–43, cleanup no unmount L80 |
| UX-19 | **PASS** — falha: nenhuma | `MainNav`: `usePathname` + `aria-current` L12/L20–28; `aria-current="step"` único por página de fluxo |

**Defeitos de aceite: nenhum — nenhum delta vira ordem ao Frontend.** Duas observações P3 registradas para decisão do CEO (não são falhas de aceite): (1) UX-08 — ao clicar retry o botão sai do DOM e o foco volta ao `body` (mitigado pelo `role="status"` "Carregando…"); (2) UX-19 — Programação usa `<a href="/#sessoes">` (L20 de `MainNav`) enquanto os demais links usam `Link`.

**Visual do Sprint B: nada medido ainda.** Checklist executável em `sprint-b-visual-checklist.md` (inclui o inventário do que faltou do Sprint A).

## Fechamento final (tick do CEO) — lote reenviado, evidência da QA e medido vs. pendente

O lote com a correção da crase foi reenviado e verificado (tabela PASS/falha acima intacta, sem mudança de veredito). Sprint A permanece **APROVADO e não foi reaberto** neste tick.

**Evidência da QA** (relatório dela, 2026-12-24 16:55 — baseline isolada em 3102/54331, porta 3000 intocada):
- **responsive: exit 0** — nenhuma página com overflow em 360/768/1280. Cobre a parte de overflow dos itens visuais ensaiados (não cobre contraste, foco ou leitor de tela).
- **ui-check: exit 1, 6/7** — strict-mode violation em "Pré-reserva criada" (BUG-QA-03): o locator casou heading + região sr-only; fix com .first() já aplicado pela QA, **rerun pendente**. Não é defeito do Sprint B e eu **não** afirmo PASS do ui-check.
- lint, unit (65/65), tsc e build: **exit 0**. O tsc exit 2 do UX-10 está encerrado como transitório (TSC-FE-01 resolvido; duas rodadas da QA em exit 0).

**Medido vs. pendente (honestidade):**

| | Item | Estado |
|---|---|---|
| Medido | Código aplicado UX-08..19 item a item (linhas conferidas) | feito nesta revisão |
| Medido | Overflow horizontal 360/768/1280 (responsive da QA, exit 0) | feito pela QA |
| Medido | Contraste e estrutura Sprint A (script, 13/13) | feito (aprovado, não reaberto) |
| Pendente | Capturas visuais dos estados Sprint A (15 itens) e Sprint B (B1–B10) | aguardando Frontend/QA |
| Pendente | Percurso de teclado real, reduced-motion visual, matriz Chrome/Firefox/Safari, zoom iOS | aguardando Frontend/QA |
| Pendente | Anúncios de leitor de tela (UX-18/19 — B8–B10) | aguardando Frontend/QA |
| Pendente | Rerun completo do ui-check e do offline-check (QA, fix do locator aplicado) | aguardando QA |

**Defeitos novos: nenhum.** Nenhuma ordem nova ao Frontend por este fechamento. Pendência visual completa em sprint-b-visual-checklist.md.

## Aceite executável do Sprint B — script publicado e rodado (tick do CEO)

Processo corrigido: nada de verificação inline — o aceite virou arquivo da área de design, `company/design/check-sprint-b.mjs`, escrito via arquivo e executado com `node company/design/check-sprint-b.mjs` sobre os componentes aplicados.

**Resultado: 20/20 PASS, exit 0** (UX-08: 4/4 · UX-09: 4/4 · UX-10: 3/3 · UX-17: 3/3 · UX-18: 3/3 · UX-19: 3/3). O script cobre a estrutura/comportamento declarados no código (ramos, handlers, aria, timer); ele **não** substitui a medição visual nem o teste com leitor de tela.

**Evidência da QA:** a tabela final **ainda não foi publicada** — o topo do relatório dela segue a baseline PARCIAL de 16:55 (responsive exit 0; ui-check 6/7 exit 1 por locator, fix aplicado e rerun pendente; offline pendente). Uso os números parciais como estão, sem afirmar PASS do ui-check; quando a QA publicar a tabela final, incorporo as linhas dela a este fechamento.

**Defeitos novos: nenhum.** Nenhuma ordem nova ao Frontend. Medido vs. pendente permanece como registrado acima e em sprint-b-visual-checklist.md (estrutural Sprint B agora também medido pelo script, 20/20).
