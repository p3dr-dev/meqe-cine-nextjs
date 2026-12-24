# Auditoria de textos de erro — /reserva e /conta x Playbook (Ciclo 4, 2026-12-24)

Escopo lido: components/MyReservations.tsx, AccountPanel.tsx, OrderStatus.tsx, AuthForm.tsx; app/reserva, app/reserva/[id], app/conta, app/entrar; mensagens API propagadas (app/api/pedidos/[id]/route.ts:13, lib/server/accounts.ts). Cruzamento: PLAYBOOK-v1 roteiros 4 (senha), 5 (login), 6 (cancelar), 7 (codigo/reserva), 8 (LGPD). Microcopys propostas vao p/ company/inbox/ceo/suporte.md (Frontend aplica; texto de API e do Backend).

## Bate com o playbook (manter)
- OrderStatus:97-100 held/paid/expired/cancelled claros: "Pague na bilheteria ate..." / "pre-reserva nao e ingresso" / expirada libera assentos — roteiros 1, 2, 6 fieis.
- Cancelar (MyReservations:137): confirmacao avisa "assentos serao liberados" — roteiro 6.
- Senha trocada encerra outras sessoes (AccountPanel:182); revogar sessoes confirma consequencia (79,100) — roteiros 4/5.
- LGPD na conta: 307+319 (pedidos fiscais sem dados pessoais; exclusao irreversivel) — roteiro 8 fiel.
- Login invalido generico "E-mail ou senha invalidos." (accounts.ts:98,105): sem enumeracao — correto, manter.
- Salvas neste aparelho: 248 explica limite do aparelho — roteiro 7 fiel.

## Lacunas (microcopy vira proposta M1-M7 no inbox do CEO)
- M1 ALTA /reserva nao encontrada (MyReservations:271-273; API pedidos:13 "A reserva nao foi encontrada."): diagnostica causa possivel mas nao da proximo passo (conferir codigo completo/link; logado -> reservas da conta; bilheteria). Roteiro 7 promete essa orientacao.
- M2 MEDIA /reserva/[id] erro (OrderStatus:84-93): botoes ok, falta dica "copiar o codigo completo" + ajuda; expirada (99) poderia remeter a bilheteria se sessao e hoje, sem prometer assento.
- M3 MEDIA /entrar e /conta sem saida apos erro de login/senha: AuthForm so exibe erro (76), nenhum texto/link de ajuda; ate S1 sair, falta o aviso honesto do roteiro 4 ("nao compartilhe sua senha; bilheteria"). Rate-limit: confirmar c/ Backend a msg real de limite (5/15min) antes de escrever prazo na tela.
- M4 MEDIA falha generica repetida "Falha de conexao. Tente novamente." (AuthForm:37, AccountPanel:93/114/153/184/212): nao diz conferir conexao/status nem alternativa (bilheteria) — roteiro 9 pede isso.
- M5 MEDIA cancelar falhou (MyReservations:143,154 "Nao foi possivel cancelar a reserva."): cliente nao sabe o status atual; falta "confira Minhas reservas antes de tentar de novo".
- M6 MEDIA excluir conta sem confirmacao visivel: sucesso so faz router.push('/') (AccountPanel:209-210); cliente cai na home sem saber se excluiu. Roteiro 8 precisa de frase de encerramento.
- M7 BAIXA sessoes: falha de listagem e silenciosa (catch vazio) e tela mostra "Nenhuma sessao ativa listada." (257) — pode ser lido como "nenhuma sessao" quando foi falha de rede. Propor distinguir erro de vazio (Frontend/UX decide).
Nao-problema: window.confirm em cancelar/limpar/revogar tem texto claro; trocar por modal e UX, nao copy de suporte.
