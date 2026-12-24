# ROTEIRO DE ABERTURA — VERSAO PUBLICADA (operacao bilheteria+suporte)
Publicado em 2026-12-24 (tick CEO INC-1) a partir da versao final canonica em company/suporte/ROTEIRO-ABERTURA-VENDAS.md. Uso interno de operacao; nao e pagina do cliente. Canal formal segue pendente do Pedro — nao afirmar canal nao publicado.

# Roteiro do dia de abertura de vendas — operacao Suporte x bilheteria (2026-12-24)

VERSAO FINAL (tick ABERTURA CEO, 2026-12-24): roteiro fechado p/ uso no dia; escalas de incidente na secao propria; mapa playbook abaixo.

Uso: dia em que sessoes abrem venda (ou reabrem apos fechamento). Principios: bilheteria e a verdade do pagamento (site = pre-reserva 15 min, nao ingresso); suporte nao acessa pedidos nem cria reserva — quem executa e Admin/bilheteria; registro do dia sem dados pessoais (REGISTRO-MODELO.md); canal formal pendente do Pedro — canais hoje: bilheteria, telefone conhecido da casa, Instagram @meqecine.

## Vespera (D-1, 30 min humor de checklist)
[ ] Confirmar c/ equipe/Admin (via CEO se precisar): quais sessoes com vendas abertas, mapa/PCD por sessao, cota meia 40% ativa, formas de pagamento aceitas NA BILHETERIA (confirmar na hora — nao escrever lista no FAQ sem confirmacao).
[ ] FAQ/macros revisados (preco R$40/R$20, 15 min, meia/doc) e este roteiro a mao; criar REGISTRO-AAAA-MM-DD.md.
[ ] Avisar bilheteria: picos esperados (primeiros 15 min apos abrir, 45 min antes de cada sessao), quem e o contato de INC no turno, frases proibidas (garantir assento, prometer vaga em lista de espera inexistente).
[ ] Texto factual p/ canal social (quem publica e a equipe dona do canal; Suporte so sugere): "Vendas abertas p/ [sessoes]. Reserve online e pague na bilheteria em ate 15 min — pre-reserva nao e ingresso. Meia: traga o documento. Preco: inteira R$40 / meia R$20." Nada de Pix/cartao online, reembolso ou fila nao confirmados.

## Abertura (primeira hora)
- Checkpoint a cada 30 min com bilheteria: site respondendo? onda de expiradas? meia perto da cota? Algum erro repetido (mesma tela/mensagem de 2+ clientes = INC-2 ao CEO/QA neste turno)?
- Responder rapido e curto (macros 1,2,3,9); cliente com sessao hoje sempre primeiro.
- Nao inventar estoque: "esgotou" so apos bilheteria/Admin confirmar na sessao; online lotado = orientar proxima sessao/programacao.

## Durante o dia — casos especiais
| Caso | Resposta do Suporte | Quem executa |
|---|---|---|
| Sessao esgotou | "Para [sessao] nao ha mais lugares agora. Posso te mostrar a proxima sessao na programacao." Sem lista de espera (site nao tem) | Bilheteria decide qualquer encaixe |
| Cota de meia (40%) esgotou | "A cota de meia desta sessao acabou; inteira segue, ou outra sessao pode ter meia." Nunca furar cota | Sistema/equipe |
| Documento de meia recusado por validade/foto | Repetir /meia-entrada; sem comprovante: completar p/ inteira na bilheteria | Bilheteria confere |
| Pre-reserva expira na fila da bilheteria | "O prazo de 15 min liberou os assentos; a equipe refaz/confirma na bilheteria se ainda houver lugar." Suporte nao reativa | Admin/bilheteria |
| Assento PCD/duvida de mapa | "Confira o mapa da sessao; a equipe confirma o assento especial na bilheteria." Nao prometer tipo nao cadastrado | Equipe |
| Forma de pagamento | "Confirme na bilheteria as formas aceitas no dia; no site nao ha Pix/cartao." | Bilheteria |
| Site lento/erro repetido | Pedir print+hora+sessao (sem senha); INC-2 (2+ ou 3 iguais/1h) via CEO; sessao hoje travada p/ muitos = INC-1 imediato | QA/Backend via CEO |

## Marcos do turno
45 min antes de cada sessao: re-checar P1/P2 dessa sessao e INC aberto (ritual detalhado). Apos cada sessao: anotar no REGISTRO tema quantas vezes (expirada, meia, esgotou, expectativa-ingresso-online pos-GT-FE). Fim do dia: fechar totais por tema/canal, handoff de INC/LGPD abertos, report no topo de company/reports/suporte.md e inbox/ceo se escalar; top-3 temas vira ajuste de FAQ/macro ou spec no ciclo seguinte.

## Frases prontas do dia
Abertura: ver texto factual D-1. Lotacao: macro 9 (MACROS.md). Erro site: macro 7 + proximo update combinado. Meia cota: "A meia desta sessao chegou ao limite (40%); consigo te ajudar a ver outra sessao com meia disponivel?"

## ESCALAS DE INCIDENTE (dia de abertura)
Quem declara: Suporte classifica e comunica o CEO na hora (INC-1/2); bilheteria confirma fato de operacao (sessao travada/esgotada/site fora). Suporte nunca declara sozinho que "o sistema voltou" sem confirmacao da area/CEO.

| Nivel | Gatilho no dia de abertura | Comunicacao ao cliente | Bilheteria/equipe | Saida |
|---|---|---|---|---|
| INC-1 | Site/reserva fora ou pagamento/ingresso negado em sessao do dia p/ muitos; suspeita de vazamento/acesso indevido | CEO na hora; ao cliente so fato verificado + proximo update (ex.: "estamos verificando; bilheteria presencial segue se possivel" so se verdade); update 30/30 min | Equipe assume atendimento presencial; Suporte registra cada contato | CEO encerra c/ area; registrar duracao/temas |
| INC-2 | Mesmo erro em 2+ clientes ou 3 iguais em 1h (login, expirada em massa, mapa/assento, cota meia travada) | Ack + print/hora/sessao pedidos; update a cada 1h ate workaround | Bilheteria usa contorno manual que a equipe definir (Suporte nao inventa) | QA/Backend via CEOreproduz; Suporte confirma fim c/ equipe |
| INC-3 | 1 cliente afetado, contornavel (expirada individual, doc recusado, codigo perdido) | Macro correspondente + proximo passo presencial | Resolve no roteiro; anota p/ tendencia | Resolve no turno; 3 iguais viram INC-2 |
| INC-4 | Duvida repetida sem erro (preco, meia, cancelamento, expectativa-ingresso-online) | Macro/FAQ; anotar tema | Sem acao imediata | Vira FAQ/spec se repetir (3+ no dia) |

LGPD no dia: pedido de dados nunca vira urgencia de fila — protocola (data/canal/tipo) e segue relogio do LGPD-CHANNEL.md; vazamento suspeito = INC-1 (Seguranca via CEO), sem investigar por conta propria.

## Mapa roteiro de abertura x Playbook v1 x Macros
| Playbook | Caso tipico na abertura | Macro | Incidente-tipo |
|---|---|---|---|
| 1 expirada 15min | expira na fila/online | 1 | INC-3 (onda/erro = INC-2) |
| 2 pagamento presencial | onde/como paga, codigo != ingresso | 2 | INC-3 |
| 3 meia/documento | doc recusado, cota 40% | 3 | INC-3 (cota travada repetida = INC-2) |
| 4 esqueci a senha | sessao hoje sem login | 4 | INC-3; repetido = INC-2 |
| 5 nao consegue entrar | erro login/sessao | 4/7 | INC-2 se repetir |
| 6 cancelamento | cancela held / pago na bilheteria | 5 | INC-3 |
| 7 perdi o codigo | lookup so na bilheteria/equipe | — (FAQ item codigo) | INC-3 |
| 8 LGPD | pedido no dia: protocola, nao fura fila | 6 | vazamento = INC-1 |
| 9 erro site/PWA | tela travou, assento ocupado | 7 | INC-2; sessao hoje p/ muitos = INC-1 |
| 10 programacao/preco/PCD | esgotou, proxima sessao, mapa PCD | 9 | INC-4 (informativo) |
Regra: meio do dia vale o mapa; duvida de enquadramento, vale o playbook (roteiro completo) — este mapa so acelera.
Fechamento (tick ABERTURA CEO): mapa roteiro->playbook/macros acima publicado neste arquivo em 2026-12-24; FAQ pos-GT-FE-02 reconferido contra titulos ao vivo (home/meia) sem afirmar /ajuda (exists=false ate S2 pos-GT-FE-07).
