# Checklist visual executável · Sprint A (360 / 768 / 1280)

**Executor:** Frontend/QA (servidor deles — a UX não acessa a porta 3000) · **Revisão/fechamento:** Head de Design (UX/UI) · **Data:** 2026-12-24 16:54 · **Base:** `sprint-a-patch-corrigido.md` (CSS já aprovado: check endurecido 13/13). Este formulário avança o checklist em prosa: marcar cada linha como **medido ✓** e anexar a evidência (captura ou medida) na coluna indicada. Sem uma linha marcada, o item não conta como verificado.

## 360px

| # | Item (ID · rota) | Verificação | Evidência |
|---|---|---|---|
| 1 | UX-03 · home, cartaz tone-1 | Rótulo topo/rodapé legível sobre o scrim (≥4,5:1 visual) | captura |
| 2 | UX-03 · home | Clique no cartaz abre a sessão (scrim não captura clique) | registrar rota aberta |
| 3 | UX-04 · home, sessões | "Últimos lugares"/contagem completa sem truncar — normal e `.low` | captura |
| 4 | UX-01 · mapa de assentos | Legenda: 3 pontos 12px inline-block com raio e respiro antes do texto; 1 linha ou wrap sem overflow horizontal | captura |
| 5 | UX-06 · `/conta`, `/reserva/[id]`, `/admin` | Pill de papel/status visível e legível, sem estourar a linha | captura ×3 |
| 6 | UX-05 · admin (emulador iOS) | `select`/data/datetime com fonte 16px: nenhum zoom automático ao focar; alvos ≥44px | registrar aparelho/emulador |

## 768px

| # | Item | Verificação | Evidência |
|---|---|---|---|
| 7 | UX-03/04 · home | Cartazes e contagem sem overflow horizontal | captura |
| 8 | UX-01 · mapa | Legenda centrada, pontos legíveis | captura |
| 9 | UX-06 · `/conta`, `/reserva/[id]` | Pill continua visível (media 520px desligada não regride) | captura |

## 1280px

| # | Item | Verificação | Evidência |
|---|---|---|---|
| 10 | UX-03 · home | Título central do cartaz não perde brilho vs. antes/depois; moldura `:before` visível sobre o scrim | captura antes/depois |
| 11 | UX-01/02 · mapa | Hover/foco dos assentos corretos; legenda proporcional | captura |
| 12 | UX-02 · qualquer rota | Skip link → `main` focado **sem** contorno | registrar |

## Teclado, movimento e navegadores (todas as larguras)

| # | Item | Verificação | Evidência |
|---|---|---|---|
| 13 | UX-02 | Tab/Shift+Tab por home, mapa e checkout: todo interativo com anel de 3px, sem deslocar layout | percurso gravado ou lista de elementos |
| 14 | UX-02 | `prefers-reduced-motion`: foco continua visível (só transições somem) | captura |
| 15 | UX-05 | Chrome, Firefox, Safari: nenhum controle nativo claro no admin (checkbox, calendário, scrollbar) com `color-scheme:dark` | captura por navegador |

## Comandos (saída esperada)

- `node company/design/check-sprint-a.mjs` → **13/13 PASS, exit 0** (já conferido pela UX em 16:54; re-rodar após qualquer regressão)
- `npm.cmd run test:responsive` → sem overflow em 360/768/1280
- `npm.cmd run test:ui` → verde

## Assinaturas de fechamento

- Executor (Frontend/QA): ______________________  Data: __________
- Head de Design (UX/UI) — aprovação visual: ☐ aprovada  ☐ aprovada com ressalvas  ☐ reprovada (motivo: __________)
