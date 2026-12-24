# Checagem de consistência Suporte x site (2026-12-24, ciclo 3)

| Tema | Site/README (evidência) | Docs do Suporte | OK? |
|---|---|---|---|
| Expiração 15 min | README, CheckoutForm:158, OrderStatus:91-94 | Playbook roteiro 1, FAQ, macro 1 | Sim |
| Pagamento presencial, sem Pix/cartão online | README, privacidade:48 | Roteiro 2, FAQ, macro 2 | Sim |
| Pré-reserva ≠ ingresso | README, OrderStatus held/paid | Roteiro 2, FAQ | Sim |
| Meia: documentos + cota 40% + completar p/ inteira | /meia-entrada completa | Roteiro 3, FAQ, macro 3 | Sim |
| Preço Inteira R$40 / Meia R$20 | SiteFooter:13, /meia-entrada | Playbook roteiro 10; FAQ corrigido neste ciclo (estava ausente) | Corrigido |
| Cancelar held logado libera assentos | README, MyReservations:136-154 | Roteiro 6, FAQ, macro 5 | Sim |
| Sessão conta 8h; troca encerra outras | README, AccountPanel | Roteiro 4/5 | Sim |
| LGPD: baixar JSON + excluir em /conta; pedidos anonimizados | privacidade:60-64, AccountPanel:310 | Roteiro 8, LGPD-CHANNEL, macro 6 | Sim |
| "Esqueci senha" inexistente | AuthForm sem fluxo | Roteiro 4 honesto + spec S1 | Sim (lacuna do produto, não do texto) |
| Telefone (14) 3441-5632 | Só README | FAQ com marca [PENDENTE CEO] p/ publicar oficial | Pendente decisão |

LGPD simulada (sem dados reais): pedido dia 0 → protocolo/ack meta D+2 úteis → execução por Backend/Security via CEO → resposta meta D+5 úteis (teto legal D+15). Se D+3 sem ack do executor: reescalar ao CEO com INC-3; suspeita de vazamento: INC-1 imediato.
Achado do ciclo: FAQ sem preço → corrigido. Nenhuma macro promete o que o site não faz.
