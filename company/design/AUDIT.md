# Auditoria de UX/UI e acessibilidade · Meqe Cine

**Autora:** Head de Design (UX/UI) · **Snapshot:** 2026-12-23 19:15 (America/Sao_Paulo)
**Escopo:** `app/` (12 telas), `components/` (17 componentes) e `app/globals.css`.
**Método:** leitura integral do código; heurísticas de Nielsen; teclado/foco; ARIA e semântica; responsividade e alvos de toque; estados de erro/vazio/carregando; contraste calculado com a fórmula WCAG 2.x (luminância relativa).
**Evidência:** caminhos e seletores citados são verificáveis no código; os contrastes medidos estão na tabela abaixo; a suíte já tem `npm run test:ui` e `npm run test:responsive` (foco do modal, atalhos do admin, overflow), mas nenhuma checagem automática de contraste/axe.
**Ressalva:** o diretório é editado por outras sessões em paralelo. Os achados valem para o snapshot; revalidar o arquivo antes de corrigir.
**Revalidação 19:40:** seletores do Sprint A conferidos em `globals.css` - nenhum achado foi corrigido por outra sessão até aqui.

## Resumo executivo

- 30 achados: **2 P1**, **17 P2**, **11 P3**.
- Maior risco: legenda do mapa de assentos enganosa (UX-01) e ausência de recuperação de senha do cliente (UX-07).
- Pontos fortes: foco preso no modal de meia-entrada, skip link + `main#conteudo`, `prefers-reduced-motion` respeitado, botões com 44px no mobile, safe-area do PWA e `role=alert/status` consistente.
- Próxima alavanca: specs de contraste, foco e controles nativos (baixo risco, alto retorno) e depois estados de recuperação.

Severidade: **P0** bloqueia tudo · **P1** falha séria de acessibilidade ou tarefa · **P2** fricção/consistência · **P3** polimento.

## Medições de contraste (WCAG 2.x)

| Par (texto × fundo) | Rácio | Resultado |
|---|---|---|
| `--muted` sobre fundo / painel | 8,98 / 8,40:1 | passa |
| `--gold2` sobre fundo | 11,65:1 | passa |
| Branco sobre `--gold` (chip ativo) | 5,38:1 | passa |
| Texto escuro sobre `--gold` (`.choice button.active` base) | **3,25:1** | falha AA |
| Branco no gradiente do `.btn` (ponta clara / escura) | 4,90 / 8,87:1 | passa no limite da ponta clara |
| `.session-btn.low` | 11,15 / 8,36:1 | passa |
| Título do cartaz no centro (tones 0–5) | 5,69–11,28:1 | passa |
| Rótulo "MEQE CINE" 9px no topo do cartaz (branco cheio) | **2,20–5,66:1** (tone-1 2,20; tone-3 3,38; tone-2 4,16; tone-5 4,35) | falha AA nos tons claros |
| `.session-seats` 10px a 78% sobre a ponta clara do botão | **3,26:1** | falha AA |
| Ponto "Disponível" da legenda sobre o painel | **1,20:1** | falha 1.4.11 (3:1) |
| Borda do assento livre sobre o painel | 3,25:1 | passa 1.4.11 |
| `--pill` / nav / erro / aviso | 10,89 / 8,81 / 10,23 / 13,15:1 | passa |

## Pontos fortes (não regredir)

- Modal de meia-entrada: foco inicial, armadilha de Tab, Escape e retorno ao gatilho (`TicketChooser.tsx`).
- Skip link no header + `main#conteudo tabIndex={-1}` nas páginas públicas.
- `prefers-reduced-motion` desliga transições, animação da celebração e scroll suave.
- Alvos de toque de 44px para `.btn`, `.choice`, `.link-button` e chips no mobile; links do rodapé com 24px.
- PWA com safe-area (`env(safe-area-inset-*)`), manifest e ícones completos.
- `role="alert"`/`role="status"` nos erros e carregamentos da maioria das telas; `aria-pressed` em chips e assentos; `progress` rotulado.
- Uma única `main` por página, `h1` único, labels em todos os campos, `lang="pt-BR"`, logo decorativo com `alt=""`.
- Estados vazio/erro/carregando existentes em: programação, minhas reservas, mapa, ingressos, checkout, conta e admin.

## Achados

### P1 · Acessibilidade séria ou tarefa bloqueada

#### UX-01 · Legenda de assentos com cor errada e quase invisível
- **Tela/arquivo:** `SeatPicker` (`components/SeatPicker.tsx`) + `app/globals.css`.
- **Problema:** o ponto "Disponível" é escuro (marrom), mas as poltronas livres são verdes; a dica diz "poltronas verdes". O ponto é praticamente invisível no painel.
- **Evidência:** `.dot{background:#3a1a1d}` vs `.seat{background:#1b3a27}`; contraste do ponto contra `.panel` = **1,20:1** (mínimo 3:1 para objeto gráfico).
- **Recomendação:** igualar o ponto ao assento livre (verde) e usar o mesmo par de cores para selecionado/ocupado; manter a legenda com `aria-hidden` nos ícones.
- **Aceite:** cada ponto da legenda usa exatamente a mesma cor do estado correspondente do assento e mede ≥3:1 contra o painel.

#### UX-07 · Sem recuperação de senha para o cliente
- **Tela/arquivo:** `AuthForm` (`components/AuthForm.tsx`), rotas `app/api/auth/*`.
- **Problema:** quem esquece a senha não tem link, instrução nem fluxo de recuperação; só a equipe do cinema consegue redefinir pelo admin. É um beco sem saída na jornada de login.
- **Evidência:** nenhum link de "esqueci minha senha" no formulário; não existe rota de reset em `app/api/auth/` (há `login`, `senha` de troca com senha atual, `perfil`, `conta`…); o admin tem "Redefinir senha de uma conta".
- **Recomendação:** mínimo imediato: texto no formulário "Esqueceu a senha? Fale com a bilheteria ou use o e-mail cadastrado" com contato. Ideal (requer Backend): pedido de redefinição com token de uso único.
- **Aceite:** usuário não logado encontra um caminho explícito para recuperar acesso a partir de `/entrar`, sem depender de adivinhar o processo.

### P2 · Usabilidade e consistência

#### UX-02 · Foco visível só em assento, `.btn` e `input`
- **Arquivo:** `app/globals.css`.
- **Problema:** links, chips (botões sem `.btn`), `select`, `textarea`, `summary` e checkboxes ficam só com o foco padrão do navegador, inconsistente no tema escuro; `main` focado pelo skip link pode ganhar contorno estranho.
- **Evidência:** única regra `:focus-visible` é `.seat:focus-visible,.btn:focus-visible,input:focus-visible{outline:3px solid var(--gold2);outline-offset:3px}`.
- **Recomendação:** regra global para `a, button, select, textarea, summary, [tabindex]` com o mesmo outline; `main:focus{outline:none}`; revisar espaçamento do outline.
- **Aceite:** qualquer elemento interativo alcançável por Tab exibe indicador de foco de 3px com contraste ≥3:1 contra a superfície.

#### UX-03 · Rótulos pequenos dos cartazes com contraste baixo
- **Arquivo:** `components/MoviePoster.tsx` + tones em `globals.css`.
- **Problema:** o título central está bem posicionado e passa, mas o rótulo superior "MEQE CINE" (9px, 79% de opacidade) e o rodapé ficam sobre a parte clara do gradiente nos tones 1–3 e 5.
- **Evidência:** branco cheio sobre o topo: tone-1 **2,20:1**, tone-2 4,16:1, tone-3 3,38:1, tone-5 4,35:1; com 79% de opacidade os valores caem mais.
- **Recomendação:** escurecer a metade superior dos gradientes claros, ou usar cor de texto por tone, ou aplicar scrim semitransparente atrás dos textos pequenos; aumentar de 9px para 10–11px.
- **Aceite:** todos os textos do cartaz medem ≥4,5:1 contra o fundo efetivo do seu ponto do gradiente.

#### UX-04 · Contagem de lugares da sessão com 10px e 78% de opacidade
- **Arquivo:** `components/SessionSchedule.tsx` + `.session-seats`.
- **Problema:** "7 lugares livres"/"Últimos lugares" é informação de decisão, mas está em 10px e semitransparente sobre o vermelho.
- **Evidência:** branco a 78% sobre a ponta clara do gradiente ≈ **3,26:1**.
- **Recomendação:** opacidade 1 e 11–12px; ou fundo sólido escuro no bloco de texto.
- **Aceite:** ≥4,5:1 em toda a extensão do botão.

#### UX-05 · Controles nativos sem `color-scheme` e campos <16px no mobile
- **Arquivos:** `app/globals.css`, `AdminDashboard`.
- **Problema:** sem `color-scheme: dark`, calendários nativos (`date`, `datetime-local`), `select`, checkbox e scrollbars podem aparecer claros; `select` e inputs de data não recebem 16px no mobile e disparam zoom automático no iOS.
- **Evidência:** `color-scheme` ausente no CSS; a regra mobile cobre só `.field input, textarea, .reserve-lookup input`; `.admin-sort select` e `.period-filter input` ficam de fora.
- **Recomendação:** `:root{color-scheme:dark}` e incluir `select` e todos os inputs na regra de 16px em ≤760px.
- **Aceite:** nenhum controle nativo renderiza claro sobre o tema escuro; nenhum campo dispara zoom no iOS.

#### UX-06 · `.pill` desaparece no mobile e leva o status junto
- **Arquivos:** `app/globals.css` (`@media(max-width:520px){.pill{display:none}}`), `OrderStatus`, `AccountPanel`, `AdminDashboard`.
- **Problema:** o chip esconde "PRÉ-RESERVA/PAGO", "AGUARDANDO" e o papel da conta em telas pequenas; status é informação, não decoração.
- **Recomendação:** manter o pill (pode encolher) ou renderizar o status como texto ao lado do título.
- **Aceite:** em 360px de largura o status do pedido e o papel da conta continuam legíveis.

#### UX-08 · Erro da reserva sem saída
- **Arquivo:** `components/OrderStatus.tsx`.
- **Problema:** falhou a consulta e não há pedido carregado → só a mensagem de erro, sem "Tentar novamente", sem link para /reserva ou programação.
- **Evidência:** `if (error && !order) return <div className="panel"><p className="error" role="alert">{error}</p></div>;`
- **Recomendação:** painel de erro com botão de nova tentativa e link "Voltar à programação".
- **Aceite:** o estado de erro oferece pelo menos uma ação de recuperação por teclado.

#### UX-09 · Programação indisponível sem nova tentativa
- **Arquivo:** `components/SessionSchedule.tsx`.
- **Problema:** falha de rede mostra aviso e nunca permite tentar de novo sem recarregar a página.
- **Recomendação:** botão "Tentar novamente" que repete o fetch.
- **Aceite:** ação reexecuta a busca e restaura o estado de carregamento.

#### UX-10 · Tela de ingressos sem estado vazio
- **Arquivo:** `components/TicketChooser.tsx`.
- **Problema:** abrir `/sessao/[id]/ingressos` sem `?assentos=` mostra lista vazia, total R$ 0,00 e "Continuar" desabilitado, sem explicar o que fazer.
- **Evidência:** `seats` vazio → nenhum card; erro só apareceria em `continueNext`, que está desabilitado com `!seats.length`.
- **Recomendação:** estado vazio com "Nenhum assento foi escolhido" e CTA para `/sessao/[id]/assentos`.
- **Aceite:** a tela sempre oferece um próximo passo claro.

#### UX-11 · Navegação interna com `<a>` em todo o app (zero `next/link`)
- **Arquivos:** `SiteHeader`, `SiteFooter`, `SessionSchedule`, `OrderStatus`, `CheckoutForm` etc.
- **Problema:** cada clique interno faz recarga completa, perde estado do cliente e piora a percepção de velocidade no mobile.
- **Evidência:** nenhuma ocorrência de `next/link` em `app/` e `components/`.
- **Recomendação:** usar `Link` do Next para links internos (mantendo `a` para externos e downloads).
- **Aceite:** navegação interna sem recarga de documento; `test:ui` continua verde.

#### UX-12 · Estados de carregamento sem a casca do site
- **Arquivos:** `app/sessao/[id]/*/loading.tsx`, `app/reserva/[id]/loading.tsx`.
- **Problema:** o fallback mostra só a `main`; header e rodapé somem e voltam, causando salto visual e perda de contexto (logo, navegação).
- **Recomendação:** fallback espelhando a página final (header + skeleton do conteúdo + rodapé), ou skeleton por seção.
- **Aceite:** nenhum salto de layout entre loading e conteúdo; header e landmarks presentes no loading.

#### UX-13 · Área administrativa sem caminho de volta ao site
- **Arquivo:** `app/admin/page.tsx`, `AdminDashboard.tsx`.
- **Problema:** nem a tela de login nem o painel têm logo/link para `/`; a única saída é o botão do navegador.
- **Recomendação:** cabeçalho enxuto no admin com a marca apontando para `/` e link "Voltar ao site".
- **Aceite:** um link leva à home a partir de qualquer estado do admin, alcançável por teclado.

#### UX-14 · Banner de instalação pode cobrir o CTA fixo de assentos
- **Arquivos:** `InstallPrompt.tsx` + `globals.css`.
- **Problema:** no Android Chrome, o banner fixo (z-index 40, no rodapé) pode sobrepor o resumo fixo dos assentos e o botão "Continuar" (z-index 5, bottom 0).
- **Recomendação:** esconder o banner nas rotas de assentos/checkout ou reservar espaço com `padding-bottom` quando visível; oferecer fechamento com foco.
- **Aceite:** em 360×740 o botão primário permanece visível e clicável com o banner aberto.

#### UX-15 · Assentos com alvos pequenos e rótulos de 8–9px
- **Arquivo:** `SeatPicker` + CSS `.seat-row`.
- **Problema:** 32px no mobile e 28px em ≤380px; fonte do assento cai para 9px/8px. Passa no mínimo de 24px, mas fica abaixo dos 44px recomendados e difícil de ler.
- **Recomendação:** no máximo 10 colunas com 36–40px quando couber, ou abreviar o rótulo (só número) e mostrar a fileira na borda; nunca abaixo de 10px.
- **Aceite:** assento ≥10px de fonte e ≥32px em 360px, sem overflow horizontal.

#### UX-16 · Paleta de superfícies misturada
- **Arquivo:** `app/globals.css`.
- **Problema:** o mesmo nível de superfície oscila entre marrom-vinho (`--panel:#171112`), verde (`--panel` real: `#152119`), quase preto esverdeado (`.top:#080d0a`) e verde das sessões (`#17251b`). A marca é vermelha; os cartões parecem de outro produto.
- **Recomendação:** definir 3 tokens de superfície (fundo, painel, painel elevado) coerentes com a marca e substituir os gradientes por variáveis.
- **Aceite:** nenhuma cor de superfície hardcoded fora dos tokens.

#### UX-17 · Limite de 10 assentos silencioso
- **Arquivo:** `SeatPicker.toggle`.
- **Problema:** ao tentar o 11º assento, nada acontece; só um texto pequeno muda.
- **Recomendação:** ao atingir o limite, anunciar via `role="status"` ("Limite de 10 assentos. Remova um para escolher outro.").
- **Aceite:** tentativa além do limite produz mensagem anunciada por leitor de tela.

#### UX-18 · Feedback de "copiar código" não anunciado
- **Arquivo:** `OrderStatus.copyCode`.
- **Problema:** o texto vira "copiado!" por 2s, mas sem região viva o leitor de tela não é informado.
- **Recomendação:** `aria-live="polite"` em um status separado (e limpar o timer no unmount).
- **Aceite:** a mudança é anunciada sem mover o foco.

#### UX-19 · Sem `aria-current` na navegação e nos passos
- **Arquivos:** `SiteHeader`, páginas de fluxo.
- **Problema:** não dá para saber onde se está; os `steps` são `span` com classe `active` apenas visual.
- **Recomendação:** `aria-current="page"` no link da rota atual e `aria-current="step"` no passo ativo (ou `aria-label` no grupo de passos).
- **Aceite:** leitor de tela identifica página e etapa atual.

### P3 · Polimento

#### UX-20 · `window.confirm` em todas as ações destrutivas
- **Onde:** `MyReservations`, `AccountPanel`, `AdminDashboard`.
- **Problema:** diálogo nativo, fora do design system, sem contexto do que será perdido.
- **Recomendação:** a médio prazo, modal próprio com resumo da ação (o padrão do modal de meia-entrada já existe); no curto prazo, manter e garantir foco.
- **Aceite:** confirmação destrutiva descreve objeto e consequência, com foco preso.

#### UX-21 · Sem `aria-busy` nos envios assíncronos
- **Onde:** formulários de conta, checkout, admin.
- **Problema:** o botão desabilita e muda de texto, mas regiões assíncronas não marcam ocupação.
- **Recomendação:** `aria-busy` no formulário/região e `role="status"` para o resultado.
- **Aceite:** estados ocupado/resultado são anunciados.

#### UX-22 · Formatos de data inconsistentes
- **Onde:** home (`dd/mm hh:mm`), `OrderStatus` (`short`), checkout/ingressos (`full`), admin (`short`).
- **Recomendação:** padrão por contexto: lista curta `dd/mm às HH:mm`; detalhe `sexta-feira, 23 de dezembro, 19h30`.
- **Aceite:** um helper único de formatação por contexto.

#### UX-23 · "Equipe" na navegação do cliente
- **Arquivo:** `SiteHeader`.
- **Problema:** link de admin na navegação principal do público, duplicado no rodapé; confunde a IA do site.
- **Recomendação:** manter só no rodapé (ou em segundo nível).
- **Aceite:** navegação principal com no máximo 4 destinos orientados ao cliente.

#### UX-24 · Celebração avança sozinha em 2,8s
- **Arquivo:** `CinemaCelebration`.
- **Problema:** não há como pausar/ler; usuários com reduzida percepção de tempo podem ser levados sem entender.
- **Recomendação:** botão "Continuar" além do avanço automático (ou 5s + botão).
- **Aceite:** a pessoa controla quando sair, mantendo o atalho automático.

#### UX-25 · Consentimento do checkout em texto longo
- **Arquivo:** `CheckoutForm`.
- **Problema:** ~70 palavras legais dentro do label; alto custo cognitivo no momento de maior atrito.
- **Recomendação:** 2 frases + link "entenda como seus dados são usados" para /privacidade.
- **Aceite:** consentimento legível em 15s, com detalhe a um toque.

#### UX-26 · Páginas legais longas sem sumário
- **Telas:** `/meia-entrada`, `/privacidade`.
- **Recomendação:** sumário de âncoras no topo e `scroll-margin-top` nos títulos.
- **Aceite:** navegar por seção com um toque, por teclado.

#### UX-27 · Assentos ocupados usando `disabled`
- **Arquivo:** `SeatPicker`.
- **Problema:** botões desabilitados saem da ordem de tabulação; leitores de tela não descobrem quais assentos estão ocupados.
- **Recomendação:** `aria-disabled="true"` com clique ignorado, ou resumo textual "X assentos ocupados nesta fileira".
- **Aceite:** um leitor de tela consegue perceber os assentos indisponíveis.

#### UX-28 · Regra base `.choice button.active` com 3,25:1
- **Arquivo:** `globals.css`.
- **Problema:** a regra base usa texto escuro sobre o dourado; hoje o fluxo de ingressos sobrescreve com branco (4,9:1), mas qualquer novo uso herda a falha.
- **Recomendação:** corrigir a regra base (texto branco) ou removê-la.
- **Aceite:** toda variação de `.choice button.active` ≥4,5:1.

#### UX-29 · Nenhuma checagem automatizada de a11y na suíte
- **Contexto:** `test:ui`/`test:responsive` cobrem foco e overflow, não contraste/ARIA.
- **Recomendação (com QA):** `@axe-core/playwright` nas rotas principais, com baseline e zero violações críticas.
- **Aceite:** `npm run test:ui` reporta violações axe críticas/sérias.

#### UX-30 · Cartazes da home apontam para `#sessoes`
- **Arquivo:** `app/page.tsx`.
- **Problema:** tocar no cartaz de um filme leva à programação inteira, não àquele filme.
- **Recomendação:** link para a primeira sessão do filme ou filtrar a programação por título.
- **Aceite:** o cartaz leva a um destino específico do filme.

## Cobertura revisada

| Tela | Rota | Estado |
|---|---|---|
| Home | `/` | revisada |
| Entrar/criar conta | `/entrar` | revisada |
| Minha conta | `/conta` | revisada |
| Minhas reservas | `/reserva` | revisada |
| Reserva | `/reserva/[id]` | revisada |
| Assentos | `/sessao/[id]/assentos` | revisada |
| Ingressos | `/sessao/[id]/ingressos` | revisada |
| Checkout | `/sessao/[id]/checkout` | revisada |
| Admin | `/admin` | revisada |
| 404 | `not-found` | revisada |
| Meia-entrada | `/meia-entrada` | revisada |
| Privacidade | `/privacidade` | revisada |

## Backlog priorizado (próximos ciclos)

1. **Sprint A · CSS de baixo risco (Frontend):** UX-01, UX-02, UX-04, UX-05, UX-06, UX-03.
2. **Sprint B · Estados e navegação (Frontend):** UX-08, UX-09, UX-10, UX-12, UX-19, UX-18.
3. **Sprint C · Arquitetura:** UX-11 (`next/link`), UX-15, UX-14, UX-16.
4. **Dependência de Backend:** UX-07 (recuperação de senha).
5. **Com QA:** UX-29 (axe na suíte).
6. **Contínuo:** UX-13, UX-17, UX-20 a UX-28, UX-30.