# PACOTE DESPACHAVEL — S2 /ajuda bloco A + microcopys M1-M7 (Suporte -> CEO -> Frontend)

VERSAO FINAL (handoff CEO, 2026-12-24): este arquivo e o pacote unico. CHECKLIST-FRONTEND-POS-P0-3.md e SPEC-S2-AJUDA-CONTATO.md ficam como fontes/historico; em divergencia, vale este pacote + FAQ.md.

Para: Frontend (via CEO). De: Suporte ao Cliente. Data: 2026-12-24. Posicao na fila: apos GT-FE-07 (refinado no tick ABERTURA CEO; base BOARD 19:55Z: UX-19 -> UI P0-3 -> GT-FE SEO -> S2 /ajuda bloco A). Nao furar a fila; nao depende do canal formal (pendente do Pedro).
Fontes (nao reescrever): SPEC-S2-AJUDA-CONTATO.md, docs/suporte/FAQ.md, AUDIT-TEXTOS-ERRO-RESERVA-CONTA.md, CHECKLIST-FRONTEND-POS-P0-3.md. Retorno: relatorio do Frontend -> CEO -> Suporte atualiza playbook/FAQ/macros. S1 (Produto) e S3 (Seguranca) fora deste pacote; retorno deles tambem so via CEO.

## 1) S2 — /ajuda bloco A (publicar assim)
Rota sugerida /ajuda (Frontend decide); links: header "Ajuda", rodape, ancoras em /entrar, /reserva, /privacidade.
Conteudo = FAQ.md na ordem: Quanto custa (R$40/R$20) | Como reservo (15 min; pre-reserva != ingresso) | Como pago (presencial; sem Pix/cartao online) | Expirou | Cancelo | Perdi o codigo | Meia/documentos (-> /meia-entrada) | Esqueci a senha (texto honesto ate S1) | Meus dados LGPD (-> /privacidade, /conta) | Falar com alguem.
Bloco A "falar com alguem" (unico a publicar agora): Rua Caingangs, 326 – Centro, Tupa/SP 17600-070 · Ter–Dom · Instagram/Facebook @meqecine · atendimento na bilheteria.
Bloco B DESLIGADO ate Pedro aprovar: telefone (14) 3441-5632, e-mail formal, expediente do suporte. Sem placeholder visivel, sem WhatsApp/e-mail inventado, sem data de S1.

## 2) Microcopys M1-M7 — propostas datadas 2026-12-24 (aplicar verbatim ou devolver desvio ao CEO)
| ID | Dono | Alvo atual | Texto proposto |
|---|---|---|---|
| M1 | Frontend card; Backend msg API pedidos | MyReservations:271-273; pedidos/[id]:13 | "Reserva nao encontrada. Confira se o codigo/link esta completo; logado, veja Minhas reservas da conta. Se a sessao e hoje, a bilheteria pode ajudar presencialmente." |
| M2 | Frontend | OrderStatus:84-100 | erro: acrescer "Confira se copiou o codigo inteiro (ele fica no topo da reserva)." expirada: acrescer "Se a sessao e hoje, passe na bilheteria — nao garantimos os mesmos assentos." |
| M3 | Frontend (Backend confirma msg rate-limit antes) | AuthForm:76 (pos-erro) | "Nao consegue entrar? Nunca compartilhe sua senha. Se esqueceu, procure a bilheteria presencialmente; recuperacao online esta em tratativa." (trocar por link real quando S1 sair) |
| M4 | Frontend | catches genericos AuthForm:37, AccountPanel | "Falha de conexao. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria." |
| M5 | Frontend | MyReservations:143,154 | "Nao foi possivel cancelar agora. Confira o status em Minhas reservas antes de tentar de novo." |
| M6 | Frontend (mecanismo c/ UX) | AccountPanel:209-210 (hoje push('/') seco) | "Conta excluida. Voce saiu de todas as sessoes. Pedidos foram mantidos de forma anonimizada para fins fiscais." |
| M7 | Frontend/UX | AccountPanel:257 vs catch silencioso | falha de leitura != zero: "Nao foi possivel listar as sessoes agora. Tente atualizar a pagina." |

## 3) Aceite (QA confere)
[ ] /ajuda em 1 clique (home/header/rodape) + ancoras; mobile 360 sem overflow; headings/foco/role=alert mantidos.
[ ] Bloco B ausente nao quebra layout; nenhum canal/horario nao aprovado publicado.
[ ] Divergencia vs /meia-entrada e /privacidade (preco, 15 min, cota 40%, LGPD self-service) = nao aceito.
[ ] M1 nao confirma pedido de terceiro (so o codigo informado); M2 nao promete assento; M3 nao promete data/link de S1.
[ ] Implementacao nao toca specs S1/S3 nem codigo fora do lote (S2+M1-M7).

## 4) Handoff de volta
Frontend publica -> CEO avisa Suporte -> Suporte atualiza PLAYBOOK roteiros 4/7, FAQ e MACROS 4/7 e passa a medir no REGISTRO diario se os temas caem. Bloco B entra em pacote futuro separado, apos decisao do Pedro no BOARD.

## 5) Ordem de execucao dentro do lote (do CHECKLIST, apos GT-FE)
1 S2 /ajuda bloco A + links/ancoras -> 2 M1 -> 3 M2 -> 4 M5 -> 5 M3 -> 6 M4 -> 7 M6+M7. Motivo: S2 primeiro p/ ancoras existirem; M5 (cancelar) antes de M3/M4 por ser erro de /reserva com sessao no dia. Aceite = secao 3; qualquer desvio de texto volta ao CEO (Suporte nao edita codigo).
