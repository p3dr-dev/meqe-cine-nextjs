# Auditoria de canais — Suporte v1 (2026-12-24)

Método: leitura de CHARTER/ORG/BOARD/inbox, README, app/**/page.tsx, components/Site{Header,Footer}.tsx, AccountPanel, AuthForm, MyReservations, OrderStatus, /privacidade, /meia-entrada. Varredura JS em 36 arquivos app+components. Sem dados pessoais, sem edição de código.

## O que existe (evidência)
| Canal/fluxo | Evidência | Estado |
|---|---|---|
| Endereço+horários+preço no rodapé | SiteFooter.tsx:8-14 "Terça a domingo, Inteira R$40 Meia R$20" | OK, sem horário de atendimento do suporte |
| Instagram/Facebook @meqecine | SiteFooter.tsx:18-19; layout.tsx:63 sameAs; privacidade:70 | Único canal remoto público; sem dono/horário/SLA |
| Telefone (14) 3441-5632 | README "Contato do cinema" | NÃO está no site/rodapé/privacidade — cliente não acha |
| E-mail de suporte/atendimento | Varredura mailto/suporte@/atendimento: 0 no site | AUSENTE. Board: provedor de e-mail pendente do fundador |
| /privacidade (LGPD) | app/privacidade/page.tsx: controlador=endereço+"Atendimento na bilheteria · Instagram" | Sem e-mail/DPO, sem prazo de resposta, retenção de pedidos vaga ("prazo comercial") |
| Direitos LGPD autossserviço | /conta download JSON (/api/auth/dados) + excluir conta (DELETE /api/auth/conta c/ senha), AccountPanel.tsx:310,319; privacidade:62-64 | Bom p/ logado; visitante = só presencial na bilheteria |
| Minhas reservas / consulta por código | app/reserva/page.tsx; MyReservations.tsx; OrderStatus held/paid/expired/cancelled | OK; código é a chave, salvo local no aparelho |
| Cancelar pré-reserva | Logado: /reserva cancela held, assentos voltam (README; MyReservations.tsx:136-154) | Visitante sem conta: sem autoatendimento documentado |
| Expiração 15 min | README; CheckoutForm.tsx:158; OrderStatus.tsx:91-94 | Clara no produto; roteiro de suporte inexistente |
| Pagamento presencial | README "pré-reserva não é pagamento nem ingresso"; Pix/cartão inativos; privacidade:48 | Clara; cliente confunde código com ingresso |
| Meia-entrada | app/meia-entrada/page.tsx completa: quem tem direito, documentos, cota 40%, completar p/ inteira sem doc | Melhor página de suporte existente — replicar padrão |
| Conta/senha | /entrar login+cadastro (AuthForm.tsx); /conta trocar senha logado c/ senha atual, encerra outras sessões (8h) | SEM "esqueci minha senha" (grep esqueci/recuper=0 em AuthForm) — beco sem saída |
| Ajuda/FAQ/Contato | app/{contato,ajuda,faq,suporte,termos} exists=false | AUSENTES. Header só: Programação, Minhas reservas, Equipe, Entrar |

## Lacunas (priorizadas)
- **L1 Crítica — recuperação de senha:** cliente trancado sem fluxo; suporte nunca pede senha (ver Playbook §4). Exige spec Produto/Backend via CEO.
- **L2 Crítica — canal formal LGPD:** sem e-mail/DPO/prazo publicados; pedido por Instagram DM se perde. Exige decisão do fundador (canal + encarregado).
- **L3 Alta — telefone invisível no site:** (14) 3441-5632 só no README. Incluir no rodapé exige Frontend via CEO.
- **L4 Alta — sem SLA/dono/horário de atendimento:** Instagram sem expediente nem substituto; bilheteria absorve tudo sem roteiro.
- **L5 Alta — visitante não cancela/recupera:** sem conta, cancelar e re-localizar reserva dependem da bilheteria, sem roteiro de verificação de identidade.
- **L6 Média — sem FAQ/ajuda:** dúvidas repetidas (15 min, meia, pagamento) hoje viram DM/telefone.
- **L7 Média — retenção LGPD indefinida:** "prazo comercial" não é prazo; Financeiro/ Jurídico precisam fixar.
- **L8 Média — sem registro de atendimento:** nenhum protocolo, fila ou métrica (tema, tempo, recorrência) → Produto/QA agem no escuro.

## Regras até lá
Suporte não coleta senha, não acessa conta/pedido de cliente, não promete reembolso Pix/cartão (inexistente), não promete assento após expiração. Tudo que exige sistema = escalação via CEO com o estado da tela, nunca com dado pessoal.
