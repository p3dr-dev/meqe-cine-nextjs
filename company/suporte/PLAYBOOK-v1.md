# Playbook de Suporte v1 — Meqe Cine (@meqecine)

## 1. Tom de voz @meqecine
Acolhedor, direto, pt-BR de cidade pequena: "oi! já te ajudo", frase curta, um passo por vez. Profissional sem burocracia; nunca culpar o cliente ("o prazo de 15 min liberou os assentos" ≠ "você demorou"). Sem promessa não verificada (preço/programação/assento só do site/bilheteria). Assinatura humana: "— Equipe Meqe Cine (Bilheteria)". Emoji no máximo 1 por mensagem social, zero em LGPD/incidente.

## 2. Tempos-alvo (PROPOSTA — vigora após CEO/Pedro aprovarem canal e expediente)
| Prioridade | Exemplos | 1ª resposta | Resolução-alvo |
|---|---|---|---|
| P1 urgente | Sessão hoje + ingresso/pagamento negado; suspeita de vazamento | 15 min no horário de funcionamento | Mesmo turno, com update a cada 30 min |
| P2 alta | Reserva expirada, cancelamento, documento de meia recusado, não entra na conta c/ sessão hoje | 1h útil | 4h úteis |
| P3 normal | Programação, preço, como cancelar, dúvida de conta | 4h úteis | 1 dia útil |
| LGPD | Acesso/correção/exclusão/oposição | 2 dias úteis (protocolo) | Art. 19 LGPD: 15 dias; meta interna: 5 dias úteis |
Fora do horário (bilheteria Ter–Dom, rodapé): resposta automática com endereço, horário da próxima sessão e "retornamos na abertura". Sem canal formal (e-mail), a meta vale para telefone/Instagram/bilheteria registrados no ritual diário.

## 3. Regras invioláveis do atendente
Nunca pedir senha, código de sessão ou dado de cartão. Não acessar conta/reserva de cliente — orientar o próprio cliente (logado ou pela bilheteria/Admin da equipe). Verificar identidade só no presencial, com documento, e registrar tema/protocolo (nunca o número do documento). Pagou na bilheteria? Tratar com a equipe/Admin, não com o site.

## 4. Roteiros — 10 problemas mais prováveis
**1 Reserva expirada (15 min):** "A pré-reserva vale 15 min; expirada, os assentos voltam para venda — não consigo segurar nem reativar por aqui." Próximo passo: refazer em / (Programação) ou na bilheteria; se a sessão esgotou, orientar próxima sessão. Se expirou com erro do site → TRIAGE INC, escalar QA via CEO c/ horário/código informado pelo cliente.
**2 Pagamento presencial:** "O site não processa Pix/cartão: é pré-reserva, não ingresso. Pague na bilheteria até o prazo, apresente o código; só então vira ingresso retirado." Nunca dizer "paga online depois".
**3 Meia-entrada/documento:** Repetir /meia-entrada (estudante CIE/instituição; 60+ RG/CNH; PCD laudo/cartão + acompanhante; ID Jovem 15-29; digital oficial aceito; cota 40%). Sem doc válido/legível: "complete a diferença p/ inteira na bilheteria" — sem exceção prometida no DM.
**4 Esqueci/esquecer a senha:** Logado: /conta → trocar (senha atual; encerra outras sessões). NÃO logado: **não há fluxo no site** → "Não peça a senha a ninguém. Registrei seu caso p/ a equipe; a recuperação segura está em tratativa." Escalar Produto/Backend via CEO (spec em INBOX-CEO). Jamais criar senha por fora.
**5 Não consigo entrar:** Conferir e-mail/senha (sem ver a senha), esperar a janela de limite (5 tent./15 min por origem, README), limpar sessão expirada (8h), tentar em /entrar. Persistiu → TRIAGE, escalar Backend/QA.
**6 Cancelamento:** Logado e held: /reserva → Cancelar (assentos liberados na hora). Pago ou visitante: só bilheteria/Admin; explicar que pago não cancela sozinho no site. Confirmar tela resultante ao cliente.
**7 Perdi o código / achar reserva:** Logado: /reserva (vindas da conta). Não logado: recuperações salvas neste aparelho em /reserva; sem isso, presencial na bilheteria p/ equipe localizar — atendente remoto não busca dados de terceiros.
**8 LGPD (ver LGPD-CHANNEL.md):** Logado: /conta baixar JSON / excluir conta. Fora disso: abrir protocolo (data, canal, pedido, sem dados sensíveis), encaminhar ao CEO/Security, cumprir prazo legal. Nunca confirmar/expor dado de outra pessoa.
**9 Erro no site/app (PWA offline, assento ocupado, tela travou):** Pedir print+horário+sessão (sem senha/dados), orientar tentar de novo/na bilheteria se a sessão é hoje. Reproduzível ou 2+ clientes = INC-2+, escalar QA via CEO.
**10 Programação/preço/acessibilidade:** Preço atual do rodapé/site (Inteira R$40/Meia R$20) sempre com "programação sujeita a alterações"; PCD/assentos especiais: conferir mapa da sessão e bilheteria, não prometer tipo não cadastrado.

## 5. Encerramento
Toda conversa termina com: resumo do que foi feito, próximo passo do cliente, canal/horário de retorno. Registrar na triagem diária: data, canal, tema (1-10/INC/LGPD), P, desfecho, escalação. Sem registro, não existiu.
