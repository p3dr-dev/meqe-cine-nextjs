# Simulacao INC-2 — conflito de assento no checkout (tabletop, 2026-12-24)

Cenario FICTICIO p/ testar o ROTEIRO-ABERTURA-VENDAS.md (sem clientes/dados reais). Base viva: Produto ja detalhou P1-8 (company/product/specs/P1-8-recuperacao-de-conflito-no-checkout.md): conflito real SEATS_UNAVAILABLE 409 "Atualize o mapa e escolha outros." (booking.ts:521-522), checkout hoje mostra so a mensagem e o cliente perde a selecao/recomeca; recuperacao na mesma tela e a P1-8 (nao ao vivo ainda).

## Linha do tempo simulada x roteiro
| Hora ficticia | Evento | Passo do roteiro/escala | Resultado |
|---|---|---|---|
| Abertura+10 | Cliente 1: erro ao finalizar; mensagem "Atualize o mapa e escolha outros." | Macro 7 (erro site) + Playbook 9: pedir print/hora, sessao hoje -> bilheteria | PARCIAL: macro 7 nao pergunta etapa nem msg literal -> reproducao fraca (gap G1/G2) |
| +25 | Cliente 2, mesma msg no checkout | Registrar tema; ainda INC-3 se isolado | OK, mas REGISTRO so tem "erro site" generico (gap G6) |
| +40 | Cliente 3, mesma msg | 3 iguais/1h = INC-2: escalar CEO c/ update 1h ao cliente | PASSA no gatilho do roteiro |
| +45 | CEO recebe: 3 relatos, prints, horarios | Suporte envia (sem saber o code 409): etapa+msg+hora+tentativa | GAP G2/G4: sem mapa msg->provavel codigo, CEO/QA precisa reinterpretar |
| +60 | Bilheteria: assentos disputados seguem com hold valido de 15 min de outro cliente | Macro 7 diz "bilheteria resolve presencialmente" | GAP G5: frase pode prometer assento; precisa "equipe confirma disponibilidade; hold valido nao e furado" |
| +90 | Workaround comunicado: voltar ao mapa, escolher outros (comportamento atual) | Macro 10 proposta (abaixo) | OK hoje; apos P1-8 ao vivo, texto muda p/ recuperacao na mesma tela |

## Gaps de comunicacao (registrados ao CEO nesta data)
- G1 Macro 7 generica: nao pede etapa (assentos/ingressos/checkout), mensagem literal, horario e se tentou de novo. Correcao Suporte: macro 10.
- G2 Sem chave de triagem por mensagem: 3 telas dao erros parecidos (mapa nao carrega / voltar e escolher / 409 no envio). Cliente nao ve codigo. Proposta M8 (Frontend via Produto/P1-8): na tela de conflito, microcopy nova + mapa atualizado (isso e a propria P1-8; nao inventar texto fora dela).
- G3 FAQ nao explica conflito (verificado: sem item). Nao editar FAQ agora: apos P1-8 ao vivo, texto muda; proposta ao CEO p/ Produto+Frontend entrarem com item datado na publicacao da P1-8.
- G4 Escalacao sem campos: roteiro pede print/hora mas nao o pacote minimo (etapa, msg literal, cadeira marcada pelo cliente — rotulo de assento nao e dado pessoal —, nova tentativa sim/nao, sessao). Adotado na macro 10 como padrao de coleta; CEO encaminha a QA/Backend/Produto.
- G5 Bilheteria: contorno presencial nao dizia o obvio (hold valido de 15 min e legitimo; equipe confirma, suporte nao promete assento). Macro 10 corrige a fala.
- G6 Registro: tema "erro site" agrega conflito com falha de rede/PWA. Adicionar temas: conflito-assento e expectativa-ingresso-online (pos-GT-FE) no REGISTRO-MODELO.

## Microcopy/macro novas (datadas 2026-12-24)
Macro 10 (Suporte, ja em MACROS.md): coleta 4 itens + orientacao verdadeira hoje (voltar ao mapa e escolher outros; bilheteria confirma presencial; hold valido nao fura).
M8 proposta ao CEO p/ Frontend via Produto (na P1-8): titulo "Um assento foi reservado por outra pessoa" + "Atualizamos o mapa: seus outros assentos continuam marcados. Escolha substitutos e reserve de novo — nada e cobrado ate concluir." (alinhar a spec P1-8 antes de publicar; suporte nao publica texto de tela).

## Saida do exercicio
Roteiro ESCALAS funcionou no gatilho INC-2 e na cadencia; falhou na coleta (G1/G2/G4), na fala de bilheteria (G5) e na metrica (G6) — todos corrigiveis sem codigo. P1-8 segue com Produto; retorno so via CEO.

## CONCLUSAO (tick INC-2 CEO 2, 2026-12-24)
Veredito por etapa do roteiro: gatilho INC-2 PASSA; cadencia de update PASSA; coleta de evidencia FALHA->corrigida (macro 10); fala bilheteria FALHA->corrigida (macro 10); metrica FALHA->corrigida (REGISTRO); recuperacao do cliente na tela FALHA hoje por desenho atual (P1-8 nao ao vivo) — nao e gap de roteiro, e gap de produto com spec pronta.
Despacho ao CEO (sem contato direto c/ Produto/Frontend):
- D-INC2-1 -> Produto (via CEO): alinhar/aprovar item FAQ abaixo p/ publicar QUANDO P1-8 estiver ao vivo (antes disso vale "voltar ao mapa"): "**Dois tentaram o mesmo assento. E agora?** Quem confirma primeiro fica com a pre-reserva de 15 min. Se o conflito aparece no fim, o site atualiza o mapa na mesma tela: seus outros assentos continuam marcados e voce escolhe substitutos. Nada e cobrado ate concluir."
- D-INC2-2 -> Frontend via Produto/P1-8 (via CEO): microcopy M8 "Um assento foi reservado por outra pessoa" + "Atualizamos o mapa: seus outros assentos continuam marcados. Escolha substitutos e reserve de novo — nada e cobrado ate concluir." Botao sugerido: "Escolher substitutos". Alinhar a UX/P1-8 antes de publicar.
- D-INC2-3 -> CEO/QA: pacote minimo de escalacao da macro 10 (etapa, msg literal, hora, tentativa, cadeira marcada) como padrao de intake INC-2.
Suporte ja aplicou o que e dele (macro 10 + temas no registro). Abertura segue com mapa publicado no ROTEIRO. Canal formal pende do Pedro; nada disso depende dele.
