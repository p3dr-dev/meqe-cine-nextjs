# Revisão UX · Sprint A (UX-01..06) item a item

**Revisor:** Head de Design (UX/UI) · **Data:** 2026-12-24 16:53 · **Alvo:** diff do Frontend em `app/globals.css` (relatório Frontend 2026-12-24 13:01) · **Aceite:** `node company/design/check-sprint-a.mjs`

## Estado confirmado ao iniciar o ciclo (antes do patch)

`node company/design/check-sprint-a.mjs` → **6 FAIL estruturais + 7 PASS de contraste, exit 1** (era o esperado). Durante este ciclo o Frontend aplicou o Sprint A (13:01) e o script passou a **13/13 PASS, exit 0** (duas execuções conferidas, 13:02 e 16:53).

## Revalidação do snapshot (SPECS.md × globals.css atual)

3 divergências encontradas — nenhuma invalida o patch, todas registradas:

1. **`--panel` divergiu:** SPECS/check assumem `#152119`; atual `#171112`. As razões sobem (livre 3,25→**3,64:1**, ocupado 3,78→**4,24:1**, foco 9,70→**10,89:1** × painel atual). O script mantém `#152119` = critério conservador, válido para o aceite.
2. **UX-01 `taken` não é réplica exata:** assento atual `.seat.taken{border-color:#8d5149}` = **3,03:1** × painel atual (marginal); ponto da legenda `#a06b62` = 4,24:1 é clareamento intencional para passar com margem. Aceitar na legenda; mudar `.seat.taken` é decisão do CEO fora do Sprint A.
3. **UX-03 cor com alpha:** `.movie-poster-brand` era `color:#ffffffc9` (79%); a medição 8,24:1 assume branco opaco (com alpha, blend = 5,86:1, ainda passa). O Frontend corrigiu para `color:#fff` — **aprovado**. UX-04 real: texto `.btn{color:#fff8f2}` × `#c9363c` = **4,90:1** (≥4,5 ✓); variante `.low` texto escuro `#1b0b0c` × `#ff8a80` = 8,36:1 ✓.

## Veredito item a item (CSS atual)

| ID | Veredito | Evidência no CSS |
|---|---|---|
| UX-01 | **Cores aprovadas · estrutura REPROVADA** | `.dot/#1b3a27/#52765b`, `.sel/#c7232e/#ffb3a7`, `.taken/#573934/#a06b62` ✓ — mas `.legend .dot` perdeu `display:inline-block;border-radius:3px;margin-right:6px` da regra original. Markup é `<i class="dot">` inline dentro de `<span>` (SeatPicker): sem inline-block, `width/height:12px` não aplicam ao elemento inline. O script antigo não pegava (só olhava cor). |
| UX-02 | **Aprovado** | lista global `a,button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"]):focus-visible` 3px `--gold2` + `main:focus{outline:none}`; regra antiga removida, sem duplicar. |
| UX-03 | **Aprovado** | `.movie-poster:after` scrim exato com `pointer-events:none`; `:before{z-index:1}`, `.movie-poster>*{z-index:1}`; brand/foot `10px;color:#fff;opacity:1`. |
| UX-04 | **Aprovado** | `.session-seats{font-size:11px;font-weight:700;opacity:1}`. |
| UX-05 | **Aprovado** | `:root{color-scheme:dark;…}` único (1 ocorrência), mesclado — melhor que duplicar; regra mobile 16px exata (`select,input[type="date"],input[type="datetime-local"],.admin-sort select,.period-filter input`) no bloco `@media(max-width:760px)` existente. |
| UX-06 | **Aprovado** | substituição (não anexo) no 1º `@media(max-width:520px)`: `.pill{display:inline-flex;…10px…}`; substring `display:none` sumiu (3 blocos @520 restantes são de outros componentes). |

Sem `!important` novo nos seletores do Sprint A (6 ocorrências pré-existentes no arquivo: bloco `prefers-reduced-motion`, `.nav-account`, `animation:none` — nenhuma toca UX-01..06).

## Patch corretivo exato (1 linha · Frontend, via CEO)

UX-01 é falha da spec original (snippet "Depois" omitiu display/raio/margem) aplicada fielmente. Correção:

```css
/* antes */ .legend .dot{width:12px;height:12px;border:1px solid transparent}
/* depois */ .legend .dot{width:12px;height:12px;display:inline-block;border-radius:3px;margin-right:6px;border:1px solid transparent}
```

## Checklist de medição 360 / 768 / 1280 (após o fix · Frontend/QA no servidor deles)

- **360px:** home — cartaz tone-1 rótulo legível e clique no cartaz abre a sessão (scrim `pointer-events:none`); `.session-seats` "Últimos lugares" completo sem truncar (normal e `.low`); SeatPicker — 3 pontos 12px inline-block com raio e respiro antes do texto, legenda em 1 linha ou wrap sem overflow; `/conta`, `/reserva/[id]`, `/admin` — pill visível e legível; admin — `select`/data com fonte 16px (sem zoom iOS no emulador) e alvos ≥44px.
- **768px:** repetir cartazes/assentos sem overflow horizontal; pill continua visível; legenda do mapa centrada.
- **1280px:** scrim não apaga o título central (antes/depois lado a lado); moldura `:before` visível sobre o scrim; mapa de assentos com hover/foco; skip link → `main` sem contorno.
- **Teclado (as 3 larguras):** Tab/Shift+Tab pela home, mapa e checkout — todo interativo com anel 3px; `prefers-reduced-motion` mantém o foco (só remove transições).
- **Navegadores:** Chrome, Firefox, Safari — `color-scheme:dark` sem controle claro no admin (checkbox, calendário, scrollbar).
- **Comandos:** `node company/design/check-sprint-a.mjs` → 13 PASS (script endurecido no ciclo 2 exige o fix de UX-01); `npm.cmd run test:responsive`; `npm.cmd run test:ui`.

## Definition of done da revisão

- [ ] Frontend aplica o fix de 1 linha em UX-01 (via CEO).
- [ ] Check endurecido volta a 13/13 PASS.
- [ ] Medições 360/768/1280 anexadas pelo Frontend/QA — revisão visual final da UX só fecha com elas.

## Encerramento do CSS — 2026-12-24 16:54

O delta nº 1 foi **aplicado pelo Frontend**: `.legend .dot` atual = `{width:12px;height:12px;display:inline-block;border-radius:3px;margin-right:6px;border:1px solid transparent}`. Re-rodei `node company/design/check-sprint-a.mjs` (script endurecido) → **13/13 PASS, exit 0**. **Sprint A (CSS) aprovado e fechado.** Resta apenas a medição visual 360/768/1280 do checklist acima, a executar pelo Frontend/QA; a revisão visual final fecha com essas evidências. Ver `sprint-a-patch-corrigido.md`.

## Aprovação formal do Sprint A — 2026-12-24 16:55 (tick do CEO)

**Veredito: APROVADO** (escopo: CSS e aceite executável). Re-rodei `node company/design/check-sprint-a.mjs` (endurecido) → **13/13 PASS, exit 0** e conferi cada delta no `app/globals.css` real:

| ID | Esperado (patch corrigido) | CSS real conferido | Status |
|---|---|---|---|
| UX-01 | `.legend .dot` 12px + `display:inline-block;border-radius:3px;margin-right:6px`; cores livre/selecionado/ocupado | idêntico, com `#1b3a27/#52765b`, `#c7232e/#ffb3a7`, `#573934/#a06b62` | ✓ |
| UX-02 | foco global + `main:focus{outline:none}` | idêntico | ✓ |
| UX-03 | scrim `:after` + z-index + brand `10px;color:#fff;opacity:1` | idêntico | ✓ |
| UX-04 | `.session-seats{11px;opacity:1}` | idêntico | ✓ |
| UX-05 | `:root{color-scheme:dark}` único + 16px mobile | mesclado no `:root` existente; regra de 16px exata | ✓ |
| UX-06 | `.pill` visível ≤520px (substituindo `display:none`) | `inline-flex` 10px no 1º bloco @520 | ✓ |

**Defeitos de CSS: nenhum.** Limite deste veredito: ele **não** cobre a medição visual 360/768/1280 (sprint-a-visual-checklist.md, pendente de execução pelo Frontend/QA) — a revisão visual final fecha quando essas evidências chegarem.
