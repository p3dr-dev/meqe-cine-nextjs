# Especificações de correção · Sprint A (CSS de baixo risco)

**Autora:** Head de Design (UX/UI) · **Snapshot:** 2026-12-23 19:52 · **Implementação:** Frontend · **Revisão:** UX
**Arquivo alvo:** `app/globals.css` · **Aceite executável:** `node company/design/check-sprint-a.mjs`

**Regras gerais**
- Revalidar o trecho atual antes de aplicar: o diretório é editado por outras sessões em paralelo.
- Um diff por achado, citando o ID e a medição antes/depois no relatório da cadeira.
- Nada de `!important` novo; manter os tokens existentes (`--gold`, `--gold2`, `--line`, `--muted`).
- Conferir em 360px, 768px e 1280px (Chrome, Firefox e Safari) e com `prefers-reduced-motion`.
- Aceite executável: o script do Sprint A roda 13 verificações (6 estruturais + 7 de contraste) e sai com código 1 se qualquer uma falhar.

> **Errata/revalidação 2026-12-24 (UX, ciclo 1-2):** (1) `--panel` atual é `#171112`, não `#152119` — razões sobem (livre 3,64:1, ocupado 4,24:1, foco 10,89:1); o script mantém `#152119` como critério conservador. (2) UX-01: o snippet "Depois" omitiu `display:inline-block;border-radius:3px;margin-right:6px` da regra `.dot` original — confirmar sempre essas 3 declarações em `.legend .dot`, senão `width/height` não aplicam ao `<i>` inline do SeatPicker. (3) UX-03: incluir `color:#ffffff` na regra brand/foot (o original `#ffffffc9` tem alpha; a medição 8,24:1 assume opaco). `.seat.taken` atual `#8d5149` = 3,03:1 × painel atual — o `#a06b62` da legenda é clareamento intencional, não réplica. Revisão completa: `company/design/sprint-a-review.md`.

---

## UX-01 · Legenda de assentos coerente e visível
**Onde:** `app/globals.css` · `.dot`, `.dot.sel`, `.dot.taken` (usado só em `SeatPicker`).
**Antes:**
```css
.dot{width:10px;height:10px;display:inline-block;border-radius:3px;margin-right:6px;background:#3a1a1d}
.dot.sel{background:var(--gold)}
.dot.taken{background:#573934}
```
**Problema/evidência:** "Disponível" é marrom escuro, mas o assento livre é verde (`#1b3a27` com borda `#52765b`); a dica de tela diz "poltronas verdes". Ponto contra o painel: **1,20:1** (mínimo 3:1 para objeto gráfico, WCAG 1.4.11).

**Depois:**
```css
.legend .dot{width:12px;height:12px;border:1px solid transparent}
.dot{background:#1b3a27;border-color:#52765b}
.dot.sel{background:#c7232e;border-color:#ffb3a7}
.dot.taken{background:#573934;border-color:#a06b62}
```
**Medição depois:** borda livre × painel **3,25:1** · borda selecionado **9,70:1** · borda ocupado **3,78:1**.
**Aceite mensurável:**
- [ ] Cada ponto replica o par preenchimento+borda do assento correspondente.
- [ ] Todos medem ≥3:1 contra a superfície mais clara do painel (`#152119`).
- [ ] Em 360px a legenda continua em uma linha (ou wrap sem overflow).
**Como verificar:** DevTools → inspecionar `.dot` → contrast checker; comparar com `.seat` no mapa.
**Risco/regressão:** não usar `opacity` no ponto; o brilho da borda é o que garante o contraste.

---

## UX-02 · Foco visível em todos os interativos
**Onde:** `app/globals.css` · única regra `:focus-visible` atual.
**Antes:**
```css
.seat:focus-visible,.btn:focus-visible,input:focus-visible{outline:3px solid var(--gold2);outline-offset:3px}
```
**Problema/evidência:** chips (`.chip`), links, `select`, `textarea`, `summary` e checkboxes ficam só com o foco padrão do navegador, inconsistente no tema escuro; `main[tabindex="-1"]` focado pelo skip link pode ganhar contorno indesejado.

**Depois:**
```css
a:focus-visible,button:focus-visible,input:focus-visible,
select:focus-visible,textarea:focus-visible,summary:focus-visible,
[tabindex]:not([tabindex="-1"]):focus-visible{
  outline:3px solid var(--gold2);outline-offset:3px;
}
main:focus{outline:none}
```
**Medição depois:** anel `--gold2` × painel **9,70:1** (11,65:1 sobre o fundo da página).
**Aceite mensurável:**
- [ ] Todo elemento alcançável por Tab exibe anel de 3px com offset, sem deslocar layout.
- [ ] Skip link → `main#conteudo` não desenha contorno.
- [ ] `prefers-reduced-motion` não remove o foco (só transições).
**Como verificar:** percorrer a home, o mapa e o checkout apenas com Tab e Shift+Tab.
**Risco/regressão:** `button` já cobre `.btn` e `.seat`; remover a regra antiga evita duplicação.

---

## UX-03 · Contraste dos rótulos dos cartazes
**Onde:** `app/globals.css` · `.movie-poster`, `.movie-poster-brand`, `.movie-poster-foot`, `.tone-0..5`.
**Problema/evidência:** o título central passa (5,69–11,28:1), mas os textos de 9px no topo/rodapé ficam sobre a parte clara do gradiente: tone-1 **2,20:1**, tone-3 3,38:1, tone-2 4,16:1, tone-5 4,35:1 - e a opacidade de 79% piora.

**Depois:**
```css
.movie-poster:after{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(180deg,#0000008c 0%,#0000008c 12%,transparent 40%,transparent 60%,#0000008c 88%,#0000008c 100%);
}
.movie-poster:before{z-index:1}
.movie-poster>*{position:relative;z-index:1}
.movie-poster-brand,.movie-poster-foot{font-size:10px;opacity:1}
```
**Medição depois (scrim de 55% nas pontas):** tone-0 13,82:1 · tone-1 **8,24:1** · tone-2 11,79:1 · tone-3 10,63:1 · tone-4 13,93:1 · tone-5 12,06:1.
**Aceite mensurável:**
- [ ] Todo texto do cartaz ≥4,5:1 contra o fundo efetivo sob ele, nos 6 tones.
- [ ] O título central não perde brilho (comparar antes/depois).
**Como verificar:** DevTools → amostrar o pixel de fundo atrás de cada texto nos cartazes das 6 cores.
**Risco/regressão:** o scrim não pode capturar cliques (`pointer-events:none`).

---

## UX-04 · Contagem de lugares legível
**Onde:** `app/globals.css` · `.session-seats` (renderizado em `SessionSchedule`).
**Antes:**
```css
.session-seats{font-size:10px;font-weight:700;opacity:.78}
```
**Problema/evidência:** "7 lugares livres"/"Últimos lugares" é informação de decisão; branco a 78% sobre a ponta clara do botão = **3,26:1**.

**Depois:**
```css
.session-seats{font-size:11px;font-weight:700;opacity:1}
```
**Medição depois:** branco sobre a ponta clara do gradiente **5,15:1** (ponta escura 10,56:1).
**Aceite mensurável:**
- [ ] ≥4,5:1 nas duas pontas do gradiente.
- [ ] Texto completo em 360px (sem truncar "Últimos lugares").
**Como verificar:** 360px, sessão com poucos lugares, DevTools → contrast checker.
**Risco/regressão:** se o gradiente do botão mudar, remedir - o limite é 4,5:1, não a cor.

---

## UX-05 · Controles nativos no tema escuro e sem zoom no iOS
**Onde:** `app/globals.css` · `:root`, regra mobile de 16px.
**Antes:** `color-scheme` ausente; a regra cobre só `.field input, textarea, .reserve-lookup input`.
**Problema/evidência:** calendários (`date`, `datetime-local`), `select` e checkbox podem renderizar claros; `select` e inputs de data abaixo de 16px disparam zoom automático no iOS.

**Depois:**
```css
:root{color-scheme:dark}
@media(max-width:760px){
  select,input[type="date"],input[type="datetime-local"],
  .admin-sort select,.period-filter input{font-size:16px}
}
```
**Aceite mensurável:**
- [ ] Nenhum controle nativo aparece claro sobre o tema escuro nos 3 navegadores.
- [ ] Nenhum campo dispara zoom no iOS (fonte ≥16px em ≤760px).
- [ ] Controles com altura ≥44px no mobile, sem overflow.
**Como verificar:** abrir o admin em 390px no Safari iOS (ou emulador) e focar cada campo.
**Risco/regressão:** `color-scheme:dark` muda checkbox, scrollbar e ícones de calendário - revisar o admin inteiro.

---

## UX-06 · Status visível no mobile
**Onde:** `app/globals.css` · `@media(max-width:520px){ .pill{display:none} }`.
**Problema/evidência:** esconde "AGUARDANDO/PAGO" nos pedidos e "CLIENTE/EQUIPE" na conta - status não é decoração.

**Depois (substituir a declaração, não duplicar):**
```css
@media(max-width:520px){
  .pill{display:inline-flex;align-items:center;font-size:10px;padding:4px 8px}
}
```
**Aceite mensurável:**
- [ ] Em 360px, status de pedido e papel da conta legíveis, sem estourar a linha.
- [ ] `npm run test:responsive` sem overflow nas rotas `/admin`, `/reserva/[id]` e `/conta`.
**Como verificar:** 360px e 320px nas três rotas.
**Risco/regressão:** o pill é usado dentro de flex; testar `flex-wrap` antes de reduzir o texto.

---

## Matriz de verificação

| ID | Seletor | Medida | Antes | Depois | Mínimo |
|---|---|---|---|---|---|
| UX-01 | `.dot` | contraste vs painel | 1,20:1 | 3,25:1 | 3:1 |
| UX-02 | `:focus-visible` | cobertura | 3 seletores | global | AA 2.4.7 |
| UX-03 | `.movie-poster-brand` | tone-1 | 2,20:1 | 8,24:1 | 4,5:1 |
| UX-04 | `.session-seats` | ponta clara | 3,26:1 | 5,15:1 | 4,5:1 |
| UX-05 | `:root` | `color-scheme` | ausente | `dark` | controles escuros |
| UX-06 | `.pill` @520 | visibilidade | `display:none` | visível | status legível |

## Patch de referência (aplicar em partes, um ID por commit)

```css
/* Sprint A · UX-01..06 */
:root{color-scheme:dark}

.legend .dot{width:12px;height:12px;border:1px solid transparent}
.dot{background:#1b3a27;border-color:#52765b}
.dot.sel{background:#c7232e;border-color:#ffb3a7}
.dot.taken{background:#573934;border-color:#a06b62}

a:focus-visible,button:focus-visible,input:focus-visible,
select:focus-visible,textarea:focus-visible,summary:focus-visible,
[tabindex]:not([tabindex="-1"]):focus-visible{
  outline:3px solid var(--gold2);outline-offset:3px;
}
main:focus{outline:none}

.session-seats{font-size:11px;font-weight:700;opacity:1}

.movie-poster:after{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(180deg,#0000008c 0%,#0000008c 12%,transparent 40%,transparent 60%,#0000008c 88%,#0000008c 100%);
}
.movie-poster:before{z-index:1}
.movie-poster>*{position:relative;z-index:1}
.movie-poster-brand,.movie-poster-foot{font-size:10px;opacity:1}

@media(max-width:760px){
  select,input[type="date"],input[type="datetime-local"],
  .admin-sort select,.period-filter input{font-size:16px}
}
@media(max-width:520px){
  .pill{display:inline-flex;align-items:center;font-size:10px;padding:4px 8px}
}
```

## Definição de pronto (revisão UX)
- [ ] Um commit por ID, citando a medição antes/depois.
- [ ] `node company/design/check-sprint-a.mjs` com 13 PASS.
- [ ] `npm run test:responsive` e `npm run test:ui` verdes.
- [ ] Nenhum `!important` novo e nenhum token duplicado.
- [ ] Revisão da cadeira registrada em `company/reports/ux.md`.

---

# Especificações · Sprint B (estados de recuperação e semântica)

**Snapshot:** 2026-12-23 19:36 · **Implementação:** Frontend

## UX-08 · Erro da reserva com recuperação
**Arquivo:** `components/OrderStatus.tsx`
```tsx
if (error && !order) return (
  <div className="panel">
    <p className="error" role="alert">{error}</p>
    <div className="session-actions mt-12">
      <button className="btn" type="button" onClick={() => void refresh()}>Tentar novamente</button>
      <a className="btn secondary" href="/reserva">Minhas reservas</a>
      <a className="btn secondary" href="/">Ver programação</a>
    </div>
  </div>
);
```
**Aceite:** o estado de erro tem retry e duas saídas; tudo alcançável por teclado; `refresh()` limpa o erro antes de buscar.

## UX-09 · Programação com "Tentar novamente"
**Arquivo:** `components/SessionSchedule.tsx`
```tsx
const [attempt, setAttempt] = useState(0);
// useEffect(..., [attempt]) e botão:
<button className="btn secondary" type="button" onClick={() => { setLoading(true); setUnavailable(false); setAttempt(a => a + 1); }}>
  Tentar novamente
</button>
```
**Aceite:** a falha exibe o aviso + botão; o clique volta ao estado "Carregando sessões…" e refaz o fetch com AbortController.

## UX-10 · Estado vazio da escolha de ingressos
**Arquivo:** `components/TicketChooser.tsx`
```tsx
{!seats.length && (
  <div className="notice">
    <p className="mt-0">Nenhum assento foi escolhido para esta sessão.</p>
    <a className="btn" href={`/sessao/${id}/assentos`}>Escolher assentos</a>
  </div>
)}
```
**Aceite:** abrir a rota sem `?assentos=` mostra explicação e CTA; o resumo "R$ 0,00" e o botão desabilitado só aparecem junto do estado vazio (ou são ocultados).

## UX-17 · Aviso ao atingir o limite de assentos
**Arquivo:** `components/SeatPicker.tsx`
```tsx
const [limitHit, setLimitHit] = useState(false);
function toggle(seat: string) {
  ...
  if (!selected.includes(seat) && selected.length >= MAX_SEATS) { setLimitHit(true); return; }
  setLimitHit(false); ...
}
// no resumo:
{limitHit && <p className="error" role="status">Limite de 10 assentos. Remova um para escolher outro.</p>}
```
**Aceite:** a tentativa do 11º assento produz mensagem anunciada e o assento não muda de estado.

## UX-18 · Anúncio do "copiar código"
**Arquivos:** `components/OrderStatus.tsx`, `app/globals.css`
```css
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
```
```tsx
<span className="sr-only" role="status" aria-live="polite">{copied ? 'Código da reserva copiado' : ''}</span>
```
Guardar o `setTimeout` em `useRef` e limpar no unmount.
**Aceite:** o texto é anunciado; nenhum timer vaza após navegar.

## UX-19 · `aria-current` na navegação e nos passos
**Arquivos:** `components/SiteHeader.tsx` (ou novo `MainNav` client com `usePathname`), páginas de fluxo.
```tsx
<a href="/reserva" aria-current={pathname === '/reserva' ? 'page' : undefined}>Minhas reservas</a>
<span className="step active" aria-current="step">2 · Tipo de ingresso</span>
```
**Aceite:** leitor de tela anuncia a página atual e a etapa atual; visual não muda.