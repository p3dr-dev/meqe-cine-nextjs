# Spec P0-2 - Janela de pré-reserva e renovação

Status: aprovado pelo CEO em 23/12/2026; interpretação do teto ADOTADA pelo CEO em 2026-12-24 (BOARD) - renovação só com pedido held não expirado e antes de starts_at-2h; criação mantém margem de 15 min · Autor: Head de Produto (CPO)
Prioridade: P0 · Roadmap: P0-2 · Dependências: nenhuma externa
Áreas: Backend, Frontend, UX, Segurança, QA

## 1. Problema
A pré-reserva expira em 15 minutos fixos (`HOLD_MINUTES = 15`; `expires_at = NOW() + INTERVAL '15 minutes'`) e não há renovação. Quem reserva de casa precisa chegar ao cinema e pagar nesse prazo; ao expirar, perde os assentos e recomeça. Pedido expirado não pode ser pago pela bilheteria. A expiração é preguiçosa (CTO), então a tela pode mostrar ativa uma reserva vencida até alguém consultar.

## 2. Decisão do CEO (23/12/2026)
"Renovável enquanto o cliente estiver ativo, com teto de 2h antes da sessão" (`company/BOARD.md` e `company/inbox/produto.md`).

## 3. Interpretação adotada pelo CEO (2026-12-24, BOARD)
- **Renovação:** permitida só enquanto o pedido estiver ativo (`held`, não expirado) e antes de `starts_at - 2h`; nenhuma renovação estende além de `starts_at - 2h`.
- **Criação:** mantém a margem operacional atual de 15 min antes do início. Nas 2h finais o hold é curto (15 min) e **não renovável**.
- **Por quê:** o admin não cria pedidos (só confirma, cancela e faz check-in). Se o teto de 2h valesse para toda pré-reserva, a bilheteria não conseguiria vender ingresso nas 2h finais, quando grande parte do público chega.
- **Decisão fechada:** o teto literal de 2h não se aplica à criação; vale só para a renovação, nos termos acima. Não reabrir sem nova decisão do CEO no BOARD.

## 4. Regras de comportamento
- `hold_minutes` por sessão: padrão 120, faixa 15-240 (admin configura).
- `expires_at` do pedido e `hold_expires_at` dos assentos iguais; nunca depois de `starts_at - 15 min`.
- A janela é gravada no pedido na criação; mudar a configuração depois não altera pedidos existentes.
- Renovação: só pedido `held` não expirado, antes de `starts_at - 2h`; estende ambos atomicamente até `min(now + 60 min, starts_at - 2h)`.
- Limites: até 2 renovações por pedido e 6 por origem/hora (Segurança pode ajustar). Renovação não consome a cota de criação (3 pedidos/12 assentos por 15 min).
- Pedido expirado libera assentos; a página oferece voltar à sessão em um toque.
- Todos os textos deixam de dizer "15 minutos" fixo: home ("Como funciona"), mapa, checkout e confirmação refletem a janela real.

## 5. Experiência
- Countdown na confirmação, em `/reserva/[id]` e na lista de reservas da conta.
- Normal até 5 min restantes; alerta visual e texto com `aria-live="polite"` quando faltar menos de 5 min.
- Botão "Renovar pré-reserva" com o novo prazo após a ação; erros 409/410/429 explicam e oferecem caminho de volta.
- Página expirada: "Os assentos foram liberados" + CTA para a sessão.

## 6. Critérios de aceite

- **CA-1 (criação):** sessão em 3h e janela 120 min → expira em 120 min.
- **CA-2 (margem):** faltando 30 min para a sessão → hold de 15 min (nunca após o início - 15).
- **CA-3 (encerramento):** faltando 10 min → `POST /api/pedidos` responde 410 com mensagem clara.
- **CA-4 (renovação):** faltando 3h, renovar → estende 60 min sem liberar assento e a UI atualiza.
- **CA-5 (teto):** faltando 2h30, renovar → estende no máximo até `starts_at - 2h`; faltando 1h50, renovar → 409 "renovação encerrada".
- **CA-6 (configuração):** admin muda a janela → novos pedidos usam o valor novo; pedidos antigos mantêm o prazo antigo.
- **CA-7 (limites):** 3ª renovação → 429; excesso por origem → 429; pedido consistente.
- **CA-8 (expirado):** prazo passa → próxima consulta libera assentos, a página mostra expirada e o CTA volta à sessão.
- **CA-9 (concorrência):** duas renovações simultâneas geram uma única extensão consistente.
- **CA-10 (textos):** nenhuma tela exibe "15 minutos" fixo quando a janela configurada for diferente.
- **CA-11 (E2E):** janela customizada, renovação, teto, expiração e sessão já iniciada cobertos.

## 7. Métrica
- Taxa de expiração (expirados/criados) e conversão paga (`company/data/METRICS.md`): meta relativa de −30% de expiração vs linha de base, sem meta absoluta antes de 4 semanas.
- Renovações por pedido e tempo até pagamento como diagnóstico.

## 8. Fatiamento
- **A - Backend:** valor da janela na sessão, cálculo na criação, endpoint de renovação com lock e limites, teto.
- **B - Frontend/UX:** countdown, alerta, renovar, página expirada e textos dinâmicos.
- **C - Admin:** editar e exibir a janela na programação.
- **D - QA:** CA-1..CA-11 e concorrência.

## 9. Aberto
- Interpretação do teto: decidida pelo CEO em 2026-12-24 (BOARD) - não reabrir sem nova decisão.
- Quantidade de renovações e limite por origem (proposta: 2 e 6; Segurança revisa).
- Aviso de expiração por e-mail/WhatsApp depende de P1-2.