# Sprint C — specs de estados não cobertos (loading/vazio/erro)

**Autora:** Head de Design (UX/UI) · **Data:** 2026-12-24 16:57 · **Método:** leitura do código atual (sem editar produto) · **Implementação:** Frontend, sob ordem do CEO. Só entram itens com evidência de lacuna conferida no código; o que já está coberto está na seção final, sem spec.

## UX-20 · Programação vazia sem saída (P3)

- **Onde:** components/SessionSchedule.tsx — sucesso com zero sessões renderiza só texto: "Não há sessões futuras disponíveis no momento." (p.muted, sem role e sem ação).
- **Lacuna:** diferente do erro (UX-09, com retry), o vazio não oferece "Tentar novamente" — se a programação acabar de ser publicada, o cliente precisa recarregar a página para ver.
- **Proposta:** mesmo padrão do UX-09: notice com role="status", o texto atual + botão "Tentar novamente" (setLoading(true) + attempt++).
- **Aceite:** com zero sessões, aviso anunciado e botão visível; clicar volta a "Carregando sessões…" e refaz o fetch; teclado alcança o botão.
- **Verificar:** sessão visual bloco 7 (estado sem sessões no ambiente isolado da QA).

## UX-21 · Erro do mapa de assentos sem recuperação (P2)

- **Onde:** components/SeatPicker.tsx — no estado de erro só há o alerta de texto (p.error role="alert", linha 128 no snapshot) logo abaixo do mapa; não há ação de recuperação no painel (sem retry, sem saída para a programação). Conferido no trecho renderizado: alerta, legenda e resumo — nenhuma ação.
- **Lacuna:** se o mapa falha ao carregar, o cliente fica preso num painel sem mapa e sem caminho de volta além do navegador — mesmo padrão que UX-08/UX-09 resolveram nas outras telas.
- **Proposta:** quando houver erro e o mapa não carregou, mostrar painel de recuperação no espírito do UX-08: p.error role="alert" com a mensagem + botão "Tentar novamente" (refetch do mapa) + Link "Ver programação" para "/".
- **Aceite:** erro de carga exibe alerta + retry + saída; retry volta ao "Carregando mapa da sala…" (role="status" já existente); tudo por teclado.
- **Verificar:** sessão visual bloco 7 com falha simulada da API do mapa (método da QA).

## UX-22 · Fallbacks de Suspense sem anúncio (P3)

- **Onde:** app/sessao/[id]/checkout/page.tsx (fallback "Carregando resumo…") e app/sessao/[id]/ingressos/page.tsx (fallback "Carregando ingressos…") — div.panel simples, sem role.
- **Lacuna:** os loading.tsx dessas rotas já usam PageLoading (role="status" aria-live="polite", components/PageLoading.tsx), mas os fallbacks inline não são anunciados por leitor de tela — inconsistência entre os dois carregamentos da mesma rota.
- **Proposta:** trocar os dois fallbacks por PageLoading com o mesmo label já usado nos loading.tsx (componente existente; mudança de 1 linha por rota).
- **Aceite:** durante o suspense, o texto de carregamento é anunciado (role="status"); visual igual ao loading.tsx.

## UX-23 · Erro ao carregar reservas sem retry visível (P3, condicional)

- **Onde:** components/MyReservations.tsx — alertas de erro role="alert" (genérico e da conta) renderizam junto à lista/filtros; no trecho conferido não há botão de retry associado.
- **Lacuna (a confirmar na sessão visual):** se a carga inicial falha, a única recuperação aparente é recarregar a página.
- **Proposta (se a sessão confirmar):** botão "Tentar novamente" no alerta, reusando a função de carga já existente no componente.
- **Aceite:** erro de carga inicial/clique em retry volta ao estado "Carregando reservas…" (role="status" já existente) e recarrega; teclado alcança.
- **Verificar:** sessão visual bloco 7 com falha simulada; se houver outra via de retry no componente, este item é arquivado sem spec.

## Coberto — sem spec nova (conferido)

- OrderStatus: loading/erro/sucesso/expirado/cancelado com recuperação (UX-08) e anúncio de cópia (UX-18).
- SessionSchedule: loading, erro com retry (UX-09) — falta só o vazio (UX-20).
- TicketChooser: loading, vazio com CTA, erro com guarda (UX-10).
- SeatPicker: loading do mapa e limite (UX-17) — falta só a recuperação de erro (UX-21).
- AccountPanel e AdminDashboard: loadings, vazios textuais ("Nenhuma sessão…", "Nenhum pedido…", "Nenhuma conta…") e alertas role="alert"/"status" presentes nas buscas conferidas.
- CheckoutForm: assentos inválidos e falha de conexão com orientação ("pode ser repetida com segurança", idempotência) — coberto.
- PageLoading e RouteAnnouncer: live regions corretas e reutilizáveis (base do UX-22).

## Matriz de cobertura da varredura (fechamento) — 2026-12-24 16:58

Varredura de estados em 37 arquivos TSX (loading / vazio / erro), com leitura dos trechos. Arquivos sem nenhum desses estados foram classificados um a um:

| Grupo | Estado no código atual | Classe |
|---|---|---|
| OrderStatus, TicketChooser | loading + vazio + erro com recuperação (Sprint B) | coberto |
| AccountPanel | loading da conta, vazios (sessões), alertas de perfil/senha/exclusão | coberto |
| AdminDashboard | verificando acesso, vazios de sessões/pedidos/contas/auditoria, alertas, "Carregando…" | coberto |
| AuthForm | busy no submit ("Enviando…", botão disabled) + erro em alert | coberto |
| CheckoutForm | busy + erros com orientação de repetição segura (idempotência) | coberto |
| SeatPicker | loading do mapa + erro em alerta | gap só na recuperação (UX-21) |
| SessionSchedule | loading + erro com retry | gap só no vazio (UX-20) |
| MyReservations | loading, vazios, não-encontrada, alertas | gap condicional (UX-23) |
| loading.tsx (assentos, ingressos, checkout, reserva) | PageLoading com role="status" (ex.: "Consultando a reserva…") | coberto; fallbacks Suspense = UX-22 |
| app/not-found.tsx | 404 com título, explicação e 2 CTAs | coberto (é o próprio estado) |
| Shells/estáticos sem estados por desenho | páginas admin/conta/entrar/reserva (delegam aos componentes acima), layout, SiteHeader/Footer, MainNav | n/a |
| Utilidades sem estados de UI | BreadcrumbJsonLd (SEO), opengraph-image (imagem gerada), ServiceWorkerRegister, RouteAnnouncer (é a live region), CinemaCelebration (role="status" existente), InstallPrompt (prompt condicional beforeinstallprompt com dismiss persistido; ausência é o padrão) | n/a |

**Varredura FECHADA:** os únicos gaps de loading/vazio/erro são UX-20, UX-21, UX-22 e UX-23 (condicional). Nenhum outro gap encontrado nos 37 arquivos.

## Aceite executável do Sprint C — script e resultado (tick CAPTURAS/Sprint C)

- Script publicado como arquivo: company/design/check-sprint-c.mjs (mesmo regime do Sprint B: arquivo + node, nada inline). Ele roda sobre o código aplicado e separa **cobertos (PASS)** de **gaps (FAIL)**.
- Resultado da execução (2026-12-24 16:59): 7 PASS (cobertos), 6 FAIL (gaps). Falhas atuais: UX-20 · vazio da programação com role=status | UX-20 · vazio da programação com retry | UX-21 · erro do mapa com recuperação (retry/saída) | UX-22 · fallback checkout usa PageLoading | UX-22 · fallback ingressos usa PageLoading | UX-23 · erro de reservas com retry no entorno do alerta.
- Leitura: FAIL aqui NÃO é defeito novo descoberto por divergência — é a lista Sprint C (UX-20/21/22/23) ainda por aplicar; vira ordem do CEO ao Frontend apenas se ele aprovar as specs. Cobertos seguem PASS e não são reabertos.
- Visual: a tabela final da QA ainda não foi publicada (rechecado neste tick, topo dela segue PARCIAL 16:55) — a sessão de capturas continua ARMADA no plano, sem PASS visual afirmado.
- **Reexecução neste tick:** node company/design/check-sprint-c.mjs re-rodado sobre o aplicado -> mesmos 7 PASS (cobertos) / 6 FAIL (UX-20 x2, UX-21, UX-22 x2, UX-23), exit 1 esperado. Lista Sprint C permanece fechada como specs; nenhum gap novo apareceu na rechecagem.

## Patches exatos (tick pós-fix) — sprint-c-patches.md

Os 4 itens ganharam diffs exatos prontos para a fila pós-M7 do Frontend (antes/depois por arquivo, com notas e a linha do check-sprint-c que cada um vira): company/design/sprint-c-patches.md. Nada aplicado pela UX — implementação só sob ordem do CEO.

## Correção do checker (tick 5) — UX-23 aplicado, 13/13 estrutural

- O FAIL restante era da **janela do meu script**, não do produto: a âncora era o alerta genérico do formulário ({error &&...}) com janela de 900 chars, e o botão de retry do UX-23 está a **1447 chars** dali (medição do Frontend, reconferida: retry em MyReservations L201, onClick loadAccountOrders()).
- Correção no arquivo company/design/check-sprint-c.mjs: âncora do check UX-23 trocada para o alerta da conta ({accountError &&...}), janela de 900 mantida — o retry está a **+263 chars** dessa âncora, dentro da janela com folga.
- Reexecução: check-sprint-c = **13/13 PASS, exit 0** sobre o código atual (UX-23 aplicado pelo Frontend verificado). Isso é estrutural: a confirmação visual do UX-23 (e dos demais) segue pendente da sessão de capturas com browser — nenhum PASS visual afirmado.



