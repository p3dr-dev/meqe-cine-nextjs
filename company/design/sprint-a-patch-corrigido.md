# Patch corrigido · Sprint A (UX-01..06) — deltas vs. aplicado

**Autora:** Head de Design (UX/UI) · **Data:** 2026-12-24 16:53 · **Base:** `app/globals.css` já aplicado pelo Frontend (relatório 2026-12-24 13:01; 13 PASS no script original) · **Revisão completa:** `sprint-a-review.md` · **Implementação:** Frontend (via CEO) — a UX não edita código.

> **Status 2026-12-24 16:54:** delta obrigatório nº 1 **APLICADO** pelo Frontend (`.legend .dot` atual com `display:inline-block;border-radius:3px;margin-right:6px`); check endurecido re-rodado → **13/13 PASS, exit 0**. Sprint A (CSS) fechado — resta a medição visual 360/768/1280.

## As 3 divergências de snapshot e o tratamento no patch corrigido

1. **`--panel`:** SPECS/check assumem `#152119`; o CSS atual tem `#171112` (`:root{color-scheme:dark;--bg:#0b0808;--panel:#171112;…}`). Recalculado × painel atual: borda livre `#52765b` **3,64:1**, ocupado `#a06b62` **4,24:1**, foco `#ffb3a7` **10,89:1** (mínimos 3:1/3:1/4,5:1 ✓). **Delta no CSS: nenhum.** O script mantém `#152119` como critério conservador.
2. **Assento ocupado:** `.seat.taken{…border-color:#8d5149…}` = **3,03:1** × painel atual (marginal, ≥3:1 por pouco); o ponto da legenda `#a06b62` = 4,24:1 é clareamento intencional. **Delta: condicional** (ver tabela) — não faz parte do Sprint A original.
3. **Cartaz com alpha:** o original era `color:#ffffffc9`; a medição 8,24:1 assume branco opaco. O patch corrigido exige `color:#fff` — **o Frontend já aplicou** (`.movie-poster-brand,.movie-poster-foot{font-size:10px;letter-spacing:.22em;font-weight:800;color:#fff;opacity:1}`). **Delta: nenhum.**

## Deltas vs. globals.css aplicado (lista precisa para despacho)

| # | Seletor | Delta | Status |
|---|---|---|---|
| 1 | `.legend .dot` (UX-01) | adicionar `display:inline-block;border-radius:3px;margin-right:6px` — única mudança obrigatória | **REQUER MUDANÇA** |
| 2 | `.seat.taken` (divergência 2) | `border-color:#8d5149` → `#a06b62` (3,03→4,24:1) | **CONDICIONAL** — só com OK do CEO; fora do Sprint A |
| — | UX-02 foco global, UX-03 scrim, UX-04 `.session-seats`, UX-05 `:root`+16px, UX-06 `.pill` @520, divergências 1 e 3 | — | **SEM DELTA** (já estão no texto corrigido; o check só falha em UX-01) |

### Delta obrigatório nº 1 — texto exato

```css
/* atual (aplicado) */
.legend .dot{width:12px;height:12px;border:1px solid transparent}
/* corrigido — aplicar */
.legend .dot{width:12px;height:12px;display:inline-block;border-radius:3px;margin-right:6px;border:1px solid transparent}
```

Motivo: no `SeatPicker` o ponto é `<i class="dot">` inline dentro de `<span>`; sem `inline-block`, `width/height:12px` não aplicam e o ponto não renderiza como quadrado 12px com raio — as cores (parte aprovada) nem chegam a aparecer no tamanho certo. Esperado após o delta: `node company/design/check-sprint-a.mjs` (endurecido) → **13/13 PASS, exit 0**.

### Delta condicional nº 2 — texto exato (se o CEO aprovar)

```css
/* atual */ .seat.taken{background:#573934;border-color:#8d5149;…}
/* se aprovado */ .seat.taken{background:#573934;border-color:#a06b62;…}
```

Não despachar sem OK explícito: muda o mapa de assentos, não só a legenda.

## Checklist de medição visual — 360 / 768 / 1280 (Sprint A)

Executar após o delta nº 1, pelo Frontend/QA no servidor deles; a UX revisa as evidências. Critério por largura:

- **360px:** home — rótulo do cartaz tone-1 legível sobre o scrim e clique no cartaz abre a sessão (`pointer-events:none`); `.session-seats` "Últimos lugares" completo sem truncar (estado normal e `.low`); mapa — legenda com 3 pontos visíveis 12px (inline-block, raio, respiro antes do texto), 1 linha ou wrap sem overflow horizontal; `/conta`, `/reserva/[id]`, `/admin` — pill de status/papel visível e legível sem estourar a linha; admin — `select` e campos de data a 16px sem zoom automático no iOS (emulador), alvos ≥44px.
- **768px:** cartazes e contagem sem overflow; pill continua visível; legenda do mapa centrada em 1 linha; foco visível em chips/links/campos.
- **1280px:** scrim não apaga o título central do cartaz (comparar antes/depois); moldura `:before` visível sobre o scrim; mapa com hover/foco corretos; skip link → `main` sem contorno.
- **Teclado (nas 3 larguras):** Tab/Shift+Tab por home, mapa e checkout — todo interativo com anel de 3px; `prefers-reduced-motion` mantém o foco (remove só transições).
- **Navegadores:** Chrome, Firefox, Safari — `color-scheme:dark` sem controle nativo claro no admin (checkbox, calendário, scrollbar).
- **Comandos:** `node company/design/check-sprint-a.mjs` → 13/13 · `npm.cmd run test:responsive` · `npm.cmd run test:ui`.
- **Anexar:** capturas ou medidas por largura (360/768/1280) nos itens acima — sem isso a revisão visual não fecha.
