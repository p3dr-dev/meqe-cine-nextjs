# SPEC-S1 — "Esqueci minha senha" (para Produto tornar P1; Backend implementa; QA valida)

Atualizacao BOARD 20:03Z (CEO): esqueci-senha tratada como P1-2 §15 — Fatia 1 Backend somente apos parecer de token da Seguranca; envio real gated no provedor D1 do fundador. Esta spec segue como entrada do Suporte; macro 4/FAQ mantem texto honesto ate ir ao vivo.
Pedido do Suporte (Ciclo 2, tick CEO pós-BOARD 19:54Z). Canal formal/e-mail pende do fundador (BOARD): esta spec NAO trava no desenho; o que depende de provedor de e-mail esta sinalizado como D1.

## Problema (evidencia)
AuthForm.tsx tem so login/cadastro; /conta troca senha exige login+senha atual e encerra outras sessoes (AccountPanel/README). Sessao expira em 8h. Quem esquece fica sem saida no site: unico roteiro hoje e presencial na bilheteria (macro 4) — lento, inseguro se feito por DM/telefone, e bloqueia /reserva da conta numa sessao do mesmo dia.
Metricas de suporte a coletar a partir do REGISTRO diario: ocorrencias/semana do tema 4 e 5 do Playbook (arquivo, nao estimate).

## Objetivo / fora de escopo
OBJ: cliente dono da conta recupera acesso sozinho, sem pedir senha a ninguem e sem suporte tocar na conta.
FORA: reset por atendente/DM/telefone; alteracao da politica de senha atual (Backend confirma e mantem); login social; recuperacao de e-mail trocado (tratar como correcao de cadastro via fluxo LGPD/conta, nao aqui).

## Requisitos funcionais (aceite testavel p/ QA)
1. Em /entrar, link visivel "Esqueci minha senha" -> tela/passo proprio (pt-BR, acessivel, mobile).
2. Cliente informa e-mail; resposta EXIBIDA e sempre a mesma, exista ou nao a conta ("Se o e-mail estiver cadastrado, enviamos as instrucoes."), sem enumeracao por texto/tempo/status.
3. [D1 depende provedor e-mail do fundador] Envio de link/codigo: token opaco, guardado so como hash, uso unico, validade curta definida pela Seguranca (sugestao inicial <=1h), expira ao trocar.
4. Nova senha: confirmacao, mesma politica vigente do cadastro (Backend declara; nao afrouxar nesta spec), erros sem vazar existencia de conta.
5. Sucesso: senha trocada, todas as outras sessoes encerradas (paridade com troca logada), cliente volta ao login com mensagem clara.
6. Rate-limit: reutilizar limite atual (5 tent./15 min/origem no login/cadastro/senha — README) ou equivalente definido p/ este fluxo; msg generica ao exceder.
7. Auditoria tecnica (Backend/Security): registrar evento sem e-mail/senha/token em log; suporte nunca recebe esses dados.
8. Acessibilidade/teclado/leitor de tela como demais telas de auth; foco e aria-live nas mensagens.

## Interino (ate D1 liberar) — decisao Produto+Seguranca, nao do Suporte
Opcao A (atual): macro 4 + bilheteria presencial. Opcao B a avaliar: prova presencial na bilheteria c/ Admin executando reset assistido. DM/telefone SOZINHOS nunca bastam. Ate decisao, FAQ/suporte mantem texto honesto "fluxo online em tratativa", sem data prometida.

## Dependencias e rollout
D1 provedor de e-mail (Pedro/BOARD) destrava envio; desenho/telas/QA podem andar antes. Ao liberar: Suporte atualiza Playbook roteiro 4, FAQ (item senha) e macro 4 no mesmo ciclo; QA cobre: e-mail existe/nao existe (mesma msg), token expirado/reusado, rate-limit, sessao antiga invalidada, troca em outro aparelho.
Risco: enumeracao de contas e takeover se token/link vazar — mitigacoes nos itens 2,3,6,7; revisao Security obrigatoria antes de producao.
