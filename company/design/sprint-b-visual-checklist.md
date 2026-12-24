# Checklist visual pendente — Sprint B + o que faltou do Sprint A

**Executor:** Frontend/QA (servidor deles — a UX não acessa a porta 3000) · **Revisão:** Head de Design (UX/UI) · **Data:** 2026-12-24 16:56 · Marcar **medido ✓** e anexar a evidência indicada em cada linha. Sem linha marcada, o item não conta como verificado (runtime é da QA; a UX revisa as evidências).

## O que faltou do Sprint A (inventário — 15 itens, nenhum com evidência anexada)

Formulário completo em `sprint-a-visual-checklist.md`. Resumo do pendente: **360px** (itens 1–6: cartaz/scrim+clique, contagem sem truncar, legenda do mapa, pill em /conta + /reserva/[id] + /admin, 16px sem zoom iOS) · **768px** (7–9: sem overflow, legenda, pill) · **1280px** (10–12: título do cartaz antes/depois, mapa, skip link sem contorno) · **teclado/movimento/navegadores** (13–15: Tab completo, reduced-motion, Chrome/Firefox/Safari). CSS/aceite já aprovados (check endurecido 13/13); falta só a evidência visual.

## Sprint B — medição visual e com leitor de tela

| # | Item (ID · cenário) | Larguras | Verificação | Evidência |
|---|---|---|---|---|
| B1 | UX-08 · reserva com código inválido/erro | 360 + 1280 | Painel de erro com alerta + "Tentar novamente" + 2 saídas legíveis, sem overflow | captura ×2 |
| B2 | UX-08 · teclado | 360 | Tab alcança retry e as duas saídas com anel visível; acionar retry mostra "Carregando a reserva…" | percurso registrado |
| B3 | UX-09 · programação falhando (QA define o método: bloquear `/api/sessoes`/offline) | 360 + 1280 | Aviso de indisponibilidade + botão "Tentar novamente" visíveis | captura ×2 |
| B4 | UX-09 · retry | 360 | Clicar volta a "Carregando sessões…"; restaurando a API, a lista aparece sem reload manual | registrar sequência |
| B5 | UX-10 · ingressos sem `?assentos=` | 360 | Notice "Nenhum assento foi escolhido…" + CTA "Escolher assentos"; **sem** summary R$ 0,00/Continuar | captura |
| B6 | UX-10 · ingressos com assentos | 360 | Summary aparece com total e Continuar habilitado | captura |
| B7 | UX-17 · mapa, 10 assentos | 360 | Selecionar 10, clicar num 11º: mensagem "Limite de 10 assentos…" visível/anunciada e contagem segue 10; remover 1 faz a mensagem sumir | captura + registrar |
| B8 | UX-18 · copiar código (leitor de tela: NVDA+Chrome e VoiceOver+Safari) | — | Ao copiar, anuncia "Código da reserva copiado"; visualmente nada muda; navegar não gera erro de timer no console | registrar SR/navegador |
| B9 | UX-19 · navegação (leitor de tela) | — | Programação → Minhas reservas → Equipe → conta anuncia a página atual em cada uma | registrar anúncios |
| B10 | UX-19 · passos (leitor de tela) | — | Assentos/ingressos/checkout anunciam a etapa atual ("1", "2", "3"); visual inalterado | registrar + captura checkout |

## Comandos

- `npm.cmd run test:responsive` → sem overflow 360/768/1280 (cobre B1/B3/B5 nas rotas ensaiadas)
- `npm.cmd run test:ui` → verde (cenários de retry/vazio/limite, se cobertos pela QA)

## Assinaturas de fechamento

- Executor (Frontend/QA): ______________________  Data: __________
- Head de Design (UX/UI): ☐ Sprint B visual aprovado  ☐ aprovado com ressalvas  ☐ reprovado (motivo: __________)

## Registro medido vs. pendente — 2026-12-24 (tick do CEO)

- **Medido (estrutural, novo):** node company/design/check-sprint-b.mjs sobre o código aplicado -> 20/20 PASS, exit 0 (UX-08..19). Não é medição visual nem com leitor de tela — esses itens seguem pendentes abaixo.

- **Medido:** overflow horizontal em 360/768/1280 — responsive-check da QA em ambiente isolado (3102), **exit 0** (relatório da QA, 16:55). Código/contraste/aceite já verificados nas revisões A e B.
- **Pendente (nenhuma evidência anexada ainda):** todos os itens B1–B10 deste formulário e os 15 itens do Sprint A — capturas, teclado real, reduced-motion, matriz de navegadores/zoom iOS e anúncios de leitor de tela. O ui-check está em rerun pela QA (exit 1 anterior por locator, BUG-QA-03, fix aplicado) — não conto como PASS até a QA republicar.
