# Simulacao INC-1 — abertura de vendas (tabletop, 2026-12-24)

Cenario FICTICIO antes do primeiro dia real, contra ROTEIRO-ABERTURA-VENDAS.md (escalas INC) + CARD-DIA-ABERTURA.md. Sem clientes/dados reais. FAQ conferida neste tick: /ajuda ao vivo, sem WhatsApp/e-mail formal afirmado (telefone do README segue fora da pagina publicada ate o Pedro aprovar o bloco B).

## Cenario
Dia de abertura, 40 min antes da 1a sessao: bilheteria relata fila crescendo; 5+ clientes em DM/balcao dizem que a reserva nao conclui (erro ao finalizar) e 2 dizem que o mapa nao abre. Sessao de hoje travada p/ muitos = gatilho INC-1 do roteiro.

## Linha do tempo simulada x roteiro
| Hora fict. | Evento | Passo esperado | Resultado/gap |
|---|---|---|---|
| T+0 | Bilheteria avisa Suporte (balcao) + DM repetindo erro | Classificar INC-1, avisar CEO na hora | PASSA no gatilho; GAP A: cadeia de contato nomeada (quem chama quem) nao existe no roteiro — depende do CEO montar no D-1 |
| T+5 | CEO escalado (QA/Backend/DevOps); Suporte nao investiga causa | Suporte so registra tema/hora/canal, sem print com dados | PASSA; roteiro nao define dono do log INC separado do REGISTRO do dia (GAP B) |
| T+10 | Clientes na fila perguntam se a sessao vai ter lugar/pagamento | Comunicacao factual + macro 11: o que se sabe, o que nao se sabe, proximo update em 30 min; bilheteria segue atendimento presencial SO se a equipe confirmar | GAP C: roteiro nao trazia template de status p/ DM/balcao nem frase de seguranca sobre vendas presenciais manuais (autoridade e da equipe, nao do Suporte) |
| T+30 | Sem confirmacao de causa; fila continua | Update aos clientes no prazo prometido, mesmo sem novidade tecnica | PASSA na cadencia INC-1 (30/30) se houver alguem p/ enviar — GAP A de novo (quem cobre almoço/troca de turno) |
| T+45 | Equipe confirma contorno operacional (decisao deles/CEO) | Suporte so repassa o contorno aprovado, sem prometer assento/pagamento | GAP D: roteiro nao distingue pre-reserva (site) de venda presencial no balcao p/ a fala ao cliente — macro 11 separa as duas coisas |
| T+90 | Erro cessa p/ a equipe (confirmacao tecnica via CEO/QA) | Saida do INC-1: CEO encerra c/ a area; Suporte confirma fim so apos essa confirmacao | PASSA se respeitado; risco simulado: cliente anunciar 'voltou' antes = proibido no roteiro |
| Fim do dia | Pos-incidente | Report ao CEO em 1 dia util: duracao, temas/contagens, gaps; sem dados pessoais | Roteiro preve fechamento; GAP E: sem modelo curto de pos-incidente (campos minimos) |

## Gaps registrados ao CEO (decisao dele, nao contato direto)
- A Cadeia de contato INC-1 nomeada + cobertura de turno: montar no D-1 (CEO/bilheteria/designados por nome/canal). Suporte nao inventa telefones.
- B Log de incidente separado do REGISTRO diario: linhas hora/decisao/comunicacao, anexar ao report do dia.
- C Template de status (macro 11, abaixo) a aprovar pelo CEO p/ DM e balcao; bilheteria usa a mesma frase factual.
- D Fala de contorno: separar 'pre-reserva online' de 'venda na bilheteria'; so a equipe confirma disponibilidade/pagamento presencial.
- E Modelo pos-incidente (1 dia util): hora inicio/fim, sessões afetadas, contagens por tema, comunicacoes feitas, gaps novos. Proposta de campos nesta simulacao.

## Macro 11 (Suporte, INC-1) — texto de status
"Oi, aqui e a equipe Meqe Cine. Estamos com uma instabilidade na reserva online agora e ja escalamos. [Bilheteria segue atendendo presencialmente SOMENTE se confirmado.] Proximo retorno em ate 30 min aqui neste canal. Sua pre-reserva feita antes continua sendo tratada pela equipe na bilheteria — guarde o codigo." Proibido: causa tecnica nao confirmada, promessa de assento/horario de volta, pedir senha/dados.

## Saida do exercicio
Escala INC-1 do roteiro esta correta no gatilho e na cadencia; os buracos sao organizacionais (A-E), nao de copy isolada. Antes do dia real: CEO fecha A+C+E com bilheteria; Suporte leva macro 11 + card. Canal formal segue pendente do Pedro — INC-1 nao depende dele.

## CONCLUIDO (tick INC-1 CEO 4, 2026-12-24)
Tabletop encerrado: gaps nomeados A-E despachados ao CEO (inbox/ceo/suporte.md). Evidencia: M1 (MyReservations.tsx), M2a/M2b (OrderStatus.tsx), M3 (AuthForm.tsx), M5 (MyReservations.tsx) localizadas no codigo; M4/M6/M7 nao localizadas verbatim nesta data.

## Atualizacao pos-tick INC-1 (2026-12-24)
Rebusca normalizada no codigo: M4 'Confira sua internet' (AccountPanel+AuthForm), M6 'Conta excluida' (AccountPanel) e M7 'listar as sessoes agora' (AccountPanel) agora localizadas — superam a nota anterior de nao-localizadas. M8 nao localizada (esperado: fila P1-8, despacho CEO). M1-API despachada pelo CEO ao Backend; retorno acompanhado via relatorios/CEO, sem contato direto. Gaps A-E do tabletop seguem despachados ao CEO.

## Fechamento final M1-M7 (2026-12-24, tick CEO)
Reconferencia normalizada: M1 MyReservations, M2 OrderStatus, M3 AuthForm, M4 AccountPanel/AuthForm, M5 MyReservations, M6+M7 AccountPanel — todas localizadas; M8 ausente (gated P1-8/Produto, conf. CEO). Tabletop INC-1 concluso c/ gaps A-E despachados ao CEO anteriormente; nada novo a despachar neste tick alem deste registro.

## Fechamento tick5 INC-1 (2026-12-24)
Tabletop de abertura concluido; gaps despachados ao CEO por dono: (a) PRODUTO via CEO — guardrail/token esqueci-senha: parecer RT publicado e Fatia 1 liberada (BOARD 22:11Z), envio real gated D1 do fundador; Suporte so publica texto/fluxo apos Fatia 2 (telas) conferida ao vivo via CEO/relatorios. (b) FRONTEND via CEO — M8 gated na P1-8 (nao localizada no codigo nesta reconferencia); Fatia 2 em implementacao, textos de apoio alimentam o Suporte depois. (c) CEO+bilheteria — gaps organizacionais A-E do D-1 seguem como estao. FAQ ops-S2 atualizada sem canal formal afirmado.

## Correcao M8 tick5 (2026-12-24)
Supera a frase 'nao localizada' da secao anterior: as constantes M8 existem em components/CheckoutForm.tsx:13-15 com comentario 'gated na Fatia 2 / usar so quando a recuperacao entrar' e 3 ocorrencias (so definicao, sem renderizacao localizada). Leitura correta: texto staged/gated no codigo, NAO ao vivo na tela; FAQ-conflito segue gated. Busca 'esqueci' so acha app/ajuda (item FAQ), sem tela Fatia 2 localizada em app/components alem disso.

## Fechamento tick INC-1 (guardrail de conflito, 2026-12-24)
Tabletop de abertura concluso; gaps por dono via CEO: PRODUTO — guardrail de conflito P1-8 (recuperacao so por acao do cliente, sem reenvio/substituicao automatica, idempotencia payload/chave; texto FAQ-conflito so apos render ao vivo) e guardrail/token esqueci-senha (envio gated D1). FRONTEND via CEO — M8 segue gated (constantes CheckoutForm:13-15 sem render localizado); telas Fatia 2 em codigo (/recuperar-senha + link AuthForm:88 localizados) NAO sao afirmadas ao vivo pelo Suporte ate confirmacao CEO/QA — textos de apoio (macro4/FAQ-senha) so mudam quando aterrissarem+confirmadas. FAQ pos-S2 sem canal formal afirmado.
