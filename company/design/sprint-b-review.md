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
