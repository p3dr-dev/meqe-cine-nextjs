# Spec P1-2 - Comunicação transacional e recuperação de senha

Status: detalhada e FECHADA para dispatch em 2026-12-24 (escala do CEO a partir da SPEC-S1 do Suporte; jornada, rastreabilidade, matriz E1-E10 e portões por fatia); envio real condicionado ao provedor de e-mail do Fundador e à aprovação de Segurança · Autor: Head de Produto (CPO)
Prioridade: P1 · Roadmap: P1-2 (próxima spec P1 após P1-8/P1-1) · Entrada obrigatória incorporada: company/suporte/SPEC-S1-ESQUECI-SENHA-P1.md (Suporte, ciclo 2)
Áreas: Produto, Backend, Frontend, Segurança, QA, Suporte (playbook e interino), Dados (métricas)

## 1. Problema

Não há nenhum canal de e-mail no produto e quem esquece a senha não tem saída autosserviço. Evidência lida em 2026-12-24:
- components/AuthForm.tsx:7-83 tem só login/cadastro; nenhum link "Esqueci minha senha", nenhum modo de recuperação (grep sem match no arquivo).
- A troca de senha em /conta exige login e senha atual (lib/server/accounts.ts:283-312, changePassword) e encerra as outras sessões (307-310).
- A única redefinição é assistida pela equipe: app/api/admin/contas/senha/route.ts:6-13 chama resetAccountPassword (accounts.ts:255-281), que troca a senha, encerra todas as sessões e audita - mas expõe "Conta não encontrada" (271), correto para admin e inaceitável em fluxo público.
- Nenhuma dependência de e-mail no package.json (grep email/mail/smtp/nodemailer sem match) e nenhuma fila/template de envio. O e-mail do cadastro nunca é verificado e não há selo dele em /conta.
- Checkout já coleta e-mail opcional do comprador (CheckoutForm.tsx:145), mas nenhuma confirmação é enviada; o cliente depende de anotar código e prazo.
- BOARD: provedores de e-mail pendem do Fundador (2026-12-24); canal formal/DPO também pende do Pedro, sem travar as specs (BOARD 19:54Z, citação do Suporte).

## 2. Objetivo

Cliente resolve sozinho duas coisas: recuperar o acesso esquecido e receber os avisos que fazem a reserva funcionar (criada, prestes a expirar, paga, cancelada/expirada, e-mail verificado). Suporte nunca toca senha/token; envio real só depois da decisão de provedor, mas desenho, telas, fake e testes andam antes.

## 3. Fronteiras entre cadeiras (não duplicar)

- Suporte é dono da SPEC-S1, do playbook/macro 4 e do interino humano. Esta spec promove a S1 a requisito de produto e acrescenta o transacional; em divergência de comportamento de recuperação, vale a mais restritiva das duas até o CEO decidir.
- Segurança revisa desenho de token, enumeração, rate limit e retenção (alinhada à SPEC-S3 de retenção LGPD do Suporte) antes de qualquer envio real.
- Backend implementa token, adapter de envio (fake em teste/dev, provedor em produção), fila/retries e registro de entrega. Frontend implementa telas e mensagens. QA valida com fake. Dados define as leituras da seção 8. Produto não desenha schema nem escolhe provedor.

## 4. Decisões de produto

- D1 (gate, Fundador): provedor de e-mail (e eventual WhatsApp, fora da v1) é decisão do Pedro. Até lá vale o interino seguro da S1: sem fluxo online, vale a macro 4 presencial; DM/telefone sozinhos nunca bastam para redefinir. DM/telefone podem apenas orientar a pessoa ao balcão/conta, sem receber senha ou token.
- D2. Pedido público de recuperação nunca revela existência de conta: mesma tela, mesmo texto ("Se o e-mail estiver cadastrado, enviamos as instruções."), mesmo status HTTP para e-mail existente ou não, com rate limit por origem e por e-mail (hash, padrão dos limites atuais) e resposta genérica ao exceder. Tempo de resposta não pode ser oráculo prático: o trabalho de gerar token/enviar acontece assíncrono ou com compensação definida pela Segurança.
- D3. Token opaco, aleatório, guardado só como hash, de uso único, vinculado a conta e finalidade (redefinir senha ou verificar e-mail não se cruzam), expira ao ser usado, ao trocar a senha e quando um novo pedido o substitui. Validade: redefinição em até 30 min (mais curto que a sugestão inicial de 1h da S1; Segurança pode encurtar, nunca passar de 30). Verificação de e-mail tem validade própria definida pela Segurança (proposta: 7 dias).
- D4. Troca concluída encerra todas as sessões (paridade com resetAccountPassword:275-280, mais forte que a troca logada) e audita evento sem e-mail, senha ou token. Política de senha nova é a vigente (8 a 200 caracteres, accounts.ts:263,292-297), sem afrouxar nem apertar nesta entrega.
- D5. Redefinir pelo link prova controle da caixa postal naquele momento: sucesso marca o e-mail da conta como verificado. O selo aparece em /conta; conta não verificada continua podendo entrar como hoje (nada retroativo bloqueia login).
- D6. Base única de envio transacional, fora do caminho síncrono da reserva: falha de e-mail nunca desfaz pedido, pagamento ou troca de senha; retries são limitados e a falha final fica visível para Suporte/admin sem conteúdo sensível.
- D7. Destinatário: e-mail do comprador no pedido quando informado; senão o e-mail da conta, quando o pedido for da conta. Sem e-mail utilizável, a reserva conclui normalmente e nenhum envio é tentado.
- D8. Opt-out separa transacional essencial de marketing: o cliente pode desligar avisos não essenciais (ex.: lembrete de expiração) em /conta; confirmações de reserva/pagamento e segurança não são marketing e não dependem de opt-in promocional. Texto final passa por Segurança/LGPD (S3).

## 5. Fluxo de recuperação (promove a S1)

1. Em /entrar, link visível "Esqueci minha senha" abre passo próprio acessível, com campo de e-mail.
2. Envio mostra sempre o texto genérico de D2. Com conta existente e dentro dos limites, Backend cria token (D3) e enfileira o envio; inexistente ou limitada, nada é enviado e nada muda na tela.
3. O link leva a tela de nova senha (confirmar, mesma política), com foco e aria-live nas mensagens, como demais telas de auth.
4. Token inválido/expirado/usado: mensagem genérica única ("Este link não está mais válido. Peça um novo."), sem dizer se o motivo foi expiração, uso ou inexistência.
5. Sucesso: troca a senha, marca e-mail verificado (D5), encerra todas as sessões, volta ao login com mensagem clara. Suporte recebe apenas o tema no registro diário, nunca dado do fluxo.

### Jornada detalhada por estado (inclui o "esqueci minha senha" como item P1 de Produto)

- D9. Canal único na v1: link enviado ao e-mail (código digitável fica fora; Segurança pode exigir revisão se o provedor ou o abuso recomendarem outro desenho). O token nunca aparece em log, métrica, mensagem de suporte nem referrer de analytics; o mecanismo concreto é decisão de Segurança no B1.
- Pedido recebido (com ou sem conta): texto genérico de D2, sem enviar nada quando a conta não existe ou o limite estourou; a pessoa pode repetir o pedido depois do intervalo do limite, recebendo sempre o mesmo texto.
- Link aberto e válido: tela pede nova senha e confirmação; respostas divergentes ou fora da política (8-200) mostram erro de campo sem consumir o token, que segue válido até o prazo de 30 min.
- Token inválido, expirado ou já usado: texto único "Este link não está mais válido. Peça um novo.", com ação de voltar ao pedido; nenhum detalhe do motivo.
- Sucesso, inclusive com sessão aberta no mesmo aparelho: senha trocada, todas as sessões encerradas (a atual também), e-mail marcado verificado, retorno ao login com mensagem clara; a pessoa entra de novo com a senha nova.
- Interino até D1: nenhum estado acima é prometido na tela; vale a macro 4 presencial do Suporte, com texto honesto de que o fluxo online está em tratativa, sem data.

## 6. Transacional (matriz mínima da v1)

| Evento | Quando | Conteúdo obrigatório | Não enviar quando |
|---|---|---|---|
| Reserva criada | Pedido held criado (inclui reuso idempotente? não: só na criação) | Código, link da reserva, sessão, prazo real do hold (P0-2, nunca "15 min" fixo) | Sem e-mail utilizável (D7) |
| Expiração próxima | Uma vez, cerca de 10 min antes de expires_at, se ainda held | Código, prazo restante, link para pagar/ver | Já paga, cancelada, expirada; desligado em /conta |
| Pagamento confirmado | Transição para paid (balcão hoje; online é P1-1) | Pedido pago, sessão, código para retirada | Sem e-mail; transição repetida é a mesma |
| Cancelada/expirada | Cancelamento pelo cliente/equipe ou expiração observada | O que mudou e que os assentos foram liberados, com link da sessão | Evento interno de teste (fake) |
| E-mail verificado | Clique válido no link de verificação | Confirmação e selo em /conta | Token de outra finalidade (D3) |

Idempotência de envio por transição do pedido (mesma transição não envia duas vezes) e proibição de token/link de redefinição em qualquer template que não o de recuperação. Prazos e textos dinâmicos seguem P0-2 quando ela entrar; até lá, o prazo exibido é o real do pedido, não texto fixo novo.

## 7. Tarefas executáveis

Backend:
- B1. Tokens por finalidade: criação, hash, expiração, uso único, substituição e invalidação em troca de senha; endpoints públicos de pedido (resposta única de D2) e de conclusão, com rate limits existentes por origem. Aceite: CA-1 a CA-5.
- B2. Adapter de envio com fake para teste/dev e interface para o provedor de D1; fila com retries limitados e registro de entrega/falha sem token nem corpo sensível em log. Aceite: CA-6 a CA-9, CA-11.
- B3. Eventos da matriz da seção 6 ligados às transições atuais de pedido, com chave de idempotência por transição e exposição do estado verificado do e-mail da conta. Aceite: CA-5 a CA-8.
- B4. Revogação total de sessões na redefinição (padrão de resetAccountPassword) e auditoria sem dado sensível. Aceite: CA-3, CA-11.

Frontend (com Suporte nas microcópias):
- F1. Link em /entrar, passo de pedido, tela de nova senha e mensagens genéricas de D2/seção 5, acessíveis por teclado e leitor de tela. Aceite: CA-1, CA-4.
- F2. Selo de e-mail verificado em /conta e preferência do lembrete de expiração (D8). Aceite: CA-5, CA-10.

Suporte:
- S1. Manter a SPEC-S1 e o interino D1 como fonte; ao liberar o envio, atualizar playbook roteiro 4, FAQ e macro 4 no mesmo ciclo e medir o tema no REGISTRO diário. Aceite: CA-12.

Segurança: aprovar D2/D3/D8 e a retenção de tokens/registros (com a S3) antes do envio real; revisar logs. Aceite: CA-11.

QA:
- Q1. Com fake: existe/não existe indistinguível, token expirado/reusado/cruzado entre finalidades, rate limit, sessões antigas invalidadas, troca em outro aparelho simulado. Aceite: CA-1 a CA-5.
- Q2. Matriz transacional com relógio controlado para o aviso de expiração e contagem de envios por transição; regressão de cadastro/login/troca logada/reset de admin. Aceite: CA-6 a CA-10, CA-12.

## 8. Critérios de aceite

- CA-1. Pedido de recuperação para e-mail existente e inexistente produz a mesma tela, o mesmo texto e o mesmo status; só o existente gera envio no fake.
- CA-2. Token é de uso único, expira em até 30 min na redefinição, é invalidado por novo pedido e não serve para verificar e-mail (e vice-versa); texto de inválido é único e genérico.
- CA-3. Concluir a redefinição troca a senha pela política vigente, encerra todas as sessões antigas e registra auditoria sem e-mail, senha ou token.
- CA-4. Jornada completa por teclado/leitor de tela em /entrar e na tela de nova senha, com foco e anúncio das mensagens.
- CA-5. Verificação de e-mail por link com finalidade própria; sucesso acende o selo em /conta, e redefinir com sucesso também verifica (D5).
- CA-6. Reserva criada com e-mail utilizável gera exatamente um envio do fake com código, link e prazo real; sem e-mail, o pedido conclui sem envio e sem erro ao cliente.
- CA-7. Aviso de expiração sai uma única vez na janela definida, só enquanto held, e nunca após pago/cancelado/expirado.
- CA-8. Pagamento confirmado e cancelada/expirada geram um envio por transição; transições repetidas/idempotentes não duplicam.
- CA-9. Falha do provedor fake não desfaz reserva, pagamento nem troca de senha; após retries, a falha é visível no admin/suporte sem token nem corpo sensível.
- CA-10. Desligar o lembrete em /conta suprime só o aviso de expiração; confirmações essenciais continuam conforme D8.
- CA-11. Segurança aprova D2/D3/D8 e retenção; nenhum token, senha ou e-mail completo aparece em log, evento de produto ou mensagem de suporte nos testes.
- CA-12. Interino e rollout do Suporte conferidos (macro 4 honesta sem data prometida antes do envio real; playbook/FAQ atualizados ao liberar) e regressão de auth verde com evidência da QA.

## 9. Métrica

- Recuperação: pedidos concluídos divididos pelos pedidos iniciados (fake em teste não conta); tempo mediano pedido-conclusão; temas de senha no REGISTRO do Suporte por semana (antes/depois do autosserviço).
- Transacional: taxa de entrega e de falha por evento (seção 6), retorno ao site pelo link de expiração, taxa de expiração de pré-reservas (já existe em METRICS.md) lida junto do aviso.
- Sem meta numérica antes da base com provedor real; em fake, a meta é contagem exata por transição (CA-6 a CA-8).

## 10. Não-objetivos

- WhatsApp/SMS, login social, troca do e-mail da conta por este fluxo, política nova de senha.
- Reset por atendente, DM ou telefone como atalho (proibido em D1).
- E-mail de marketing/newsletter e prova de entrega jurídica além do registro operacional de B2.
- Reabrir P0-3: o item source/is_test é P1 separado por decisão do CEO no BOARD (19:55Z), fora desta spec.

## 11. Fatiamento

- Fatia 1 (Backend/Segurança): B1+B4 com fake, sem envio real.
- Fatia 2 (Frontend/Suporte): F1+F2 e microcópias da S1; interino D1 permanece publicado.
- Fatia 3 (Backend): B2+B3 (matriz transacional) com fake.
- Fatia 4 (QA/Segurança/Dados): Q1+Q2, aprovação de Segurança para o envio real quando D1 fechar, e leituras da seção 9.

## 12. Rastreabilidade com a SPEC-S1 do Suporte (conferida em 2026-12-24)

| SPEC-S1 (Suporte) | Onde está nesta spec | CA |
|---|---|---|
| 1. Link em /entrar, passo próprio acessível/mobile | Seção 5 passo 1 e jornada por estado; F1 | CA-4 |
| 2. Resposta sempre a mesma, sem enumeração por texto/tempo/status | D2 (inclui compensação de tempo definida pela Segurança) | CA-1 |
| 3. Token opaco hash, uso único, validade curta da Segurança | D3; mais restritivo que a sugestão da S1: redefinição em até 30 min, nunca acima | CA-2 |
| 4. Nova senha com confirmação e política vigente, sem vazar existência | D4; erro de campo não consome o token (jornada por estado) | CA-3, CA-4 |
| 5. Sucesso troca a senha, encerra sessões, volta ao login | D4/D5 e jornada: encerra todas inclusive a atual (mais forte que a troca logada, paridade com o reset assistido) | CA-3 |
| 6. Rate-limit reutilizando o atual, mensagem genérica | D2 (por origem e por e-mail em hash) | CA-1 |
| 7. Auditoria sem e-mail/senha/token; suporte nunca recebe | D4/B4; Suporte só vê o tema no REGISTRO | CA-3, CA-11 |
| 8. Acessibilidade de auth com foco e aria-live | F1 e seção 5 | CA-4 |
| Interino macro 4 e rollout (playbook/FAQ/macro ao liberar) | D1 e tarefa S1 do Suporte; opcao B da S1 nao adotada sem decisão Produto+Segurança registrada | CA-12 |

Divergência de formato registrada: a S1 admite link ou código; a D9 desta spec fixa link único na v1. Em qualquer conflito futuro não listado aqui, vale a regra mais restritiva (seção 3).

## 13. Matriz de cenários de aceite do esqueci-senha (avança a S1 para QA)

Decisão D10 (interino): até o D1 liberar, não se abre canal novo de reset assistido (opção B da S1 não adotada); vale a macro 4 presencial e o reset interno de admin existente só dentro do processo presencial definido por Suporte+Segurança, nunca como promessa na tela nem por DM/telefone.

| Cenário | Dado / quando | Então (observável) | CA |
|---|---|---|---|
| E1 e-mail existente | Pedido dentro do limite | Tela genérica de D2 e exatamente 1 envio no fake | CA-1 |
| E2 e-mail inexistente | Pedido idêntico a E1 | Mesma tela, mesmo texto e mesmo status de E1; 0 envios | CA-1 |
| E3 limite excedido | Pedidos repetidos por origem/e-mail | Resposta genérica de limite, sem token novo e sem envio além do limite | CA-1, CA-11 |
| E4 segundo pedido | Novo pedido antes de usar o link | Link anterior inválido com texto genérico; link novo funciona | CA-2 |
| E5 erro de campo | Senhas divergentes ou fora de 8-200 no link válido | Erro de campo sem consumir o token; corrigir e concluir no mesmo link dentro dos 30 min | CA-3, CA-4 |
| E6 token inválido | Expirado, reusado, inexistente ou de outra finalidade | Texto único de inválido, sem distinguir o motivo; token de redefinição não verifica e-mail e vice-versa | CA-2 |
| E7 já logado | Link válido aberto com sessão ativa no aparelho | Sucesso encerra todas as sessões inclusive a atual e volta ao login | CA-3 |
| E8 conta nunca verificada | Redefinição com sucesso | E-mail vira verificado e o selo acende em /conta; antes disso o login não era bloqueado | CA-5 |
| E9 outro aparelho | Sessão antiga aberta em outro dispositivo | Após a troca, a sessão antiga é recusada e a senha antiga não entra; a nova entra | CA-3 |
| E10 interino humano | Pedido por DM/telefone antes do D1 | Suporte orienta à macro 4 presencial, sem coletar senha/token e sem prometer data do fluxo online | CA-12 |

## 14. Portões de entrada e saída por fatia (pronto para dispatch)

| Fatia | Não começa antes de | Saída verificável |
|---|---|---|
| 1 Backend token (fake) | Segurança aprovar desenho de token (D2/D3: hash, finalidade, anti-replay, retenção) | E1-E7 e E9 pela API com fake; CA-1 a CA-3 e CA-11 |
| 2 Frontend telas | Contrato do passo de pedido/conclusão da Fatia 1 em fake | E1, E5, E6 e E8 na UI, teclado e leitor de tela; CA-4, CA-5 |
| 3 Transacional (fake) | Adapter fake e matriz da seção 6 com idempotência por transição | Contagens exatas por evento; falha não desfaz pedido/pagamento; CA-6 a CA-10 |
| 4 Envio real e rollout | D1 provedor do Fundador + aprovação de Segurança para produção | E10 substituído pelo fluxo online; Suporte atualiza playbook/FAQ/macro 4 no mesmo ciclo e passa a medir o tema no REGISTRO; CA-12 |

## 15. Fechamento da spec e o que falta, com dono (2026-12-24)

A spec está FECHADA para dispatch (status no cabeçalho); o que falta é implementação e gates externos, nenhum item de desenho de Produto em aberto:

| Falta | Dono | Entrada que destrava |
|---|---|---|
| Aprovar desenho de token (hash, finalidade, anti-replay, retenção) | Segurança — FEITO (parecer RESET-TOKEN-PARECER RT-01..12, aprovado com condições: fragment, job anônimo+dummy, RL 5/15 origem e 3/15 e-mail, purge 30d, 200 genérico, sha256 at-rest) | Fatia 1 liberada em fake |
| Fatia 1: token + endpoints com fake | Backend — entregue e com fechamento formal reconferido no relatório dele (migration 0011 + auth-tokens + 3 rotas; suíte re-executada 97/97 com 9 testes E1-E7/CA-1..3/CA-11 em fake); aprovada pela Segurança sem acionáveis (ciclo 27 dela: probe entropia/TTL ok, suite reset 9/9; F1-1/F1-2 homologados nos ciclos 25-26) - resta F1-3 INFO (E2E HTTP das telas da Fatia 2 + QA) | Parecer RT-01..12 publicado (gate removido); ordem do CEO (BOARD 20:03Z) cumprida |
| Fatia 2: telas /entrar, nova senha, selo em /conta | Frontend — entregue (páginas recuperar-senha/redefinir/verificar-email + forms, noindex, fragmento #t= com replaceState); homologada pela Segurança; F2-1 (metadata referrer) já fechado por ela (referrer no-referrer nas 3 páginas, ciclos 30-31 dela) - resta F2-2 (selo em /conta ao Frontend; Backend já expõe email_verified_at no shaping do usuário) e F1-3 browser E2E das telas (QA; E2E HTTP do reset já PASS pela Segurança em efêmero próprio, ciclo 32 dela) | Contrato fake da Fatia 1 |
| Fatia 3: adapter/fila e matriz transacional com fake | Backend | Fatias 1-2 em fake |
| QA dos cenários E1-E10 com fake | QA | Fatias 1-3 em fake |
| Envio real e rollout (playbook/FAQ/macro 4, medição no REGISTRO) | Suporte (rollout) + Backend (provedor) | D1 provedor de e-mail do Fundador/Pedro + aprovação de Segurança para produção |

Registro de ciclo (2026-12-24, Ciclo 14 de Produto): lacunas acima nomeadas com dono e entrada; decisão do CEO (BOARD 20:03Z) reafirma a ordem dos portões - Fatia 1 do Backend somente após parecer de token da Segurança, envio real gated no provedor D1 do Fundador. Reavaliação deste registro no ciclo em que a Segurança aprovar o desenho ou o Fundador decidir o D1, o que ocorrer primeiro; nenhuma lacuna de desenho de Produto em aberto. Atualização (Ciclo 18 de Produto, 2026-12-24): parecer da Segurança publicado e Fatia 1 liberada ao Backend em fake (envio real segue gated no D1); reavaliação passa a ser por entrega da Fatia 1 + homologação da Segurança (E1-E7/E9, CA-1 a CA-3 e CA-11) e pela decisão D1 para o envio real. Atualização (tick 4, Ciclo 19 de Produto, 2026-12-24): Fatia 1 conferida em implementação no disco pelo Backend após o parecer; cobrança segue por relatório de entrega do Backend + homologação da Segurança, com o envio real gated no D1. Atualização (tick repetido, Ciclo 20): Backend reportou a Fatia 1 entregue com exits reais (97/97, testes E1-E7 em fake) - cobrança passa a ser só a homologação da Segurança; envio real segue gated no D1. Atualização (tick P1, Ciclo 22 de Produto, 2026-12-24): Segurança já homologou a Fatia 1 com ressalvas baixas F1-1 (purge de eventos, Backend), F1-2 (ruído fake-em-prod) e F1-3 (E2E HTTP na Fatia 2/QA), re-verificada sem mudança de disco - cobrança agora é F1-1 no Backend e as telas da Fatia 2 no Frontend; envio real gated no D1. Atualização (tick repetido, Ciclo 24 de Produto, 2026-12-24): Segurança aprovou a Fatia 1 sem acionáveis (ciclo 27 dela) - resta F1-3 E2E HTTP (Fatia 2/QA) e envio real gated no D1. Atualização (tick repetido 2, Ciclo 25 de Produto, 2026-12-24): telas da Fatia 2 entregues pelo Frontend e homologadas pela Segurança com ressalva baixa F2-1 (metadata referrer no-referrer, ao Frontend) - resta o E2E HTTP das telas+fake na janela da QA (F1-3) e o envio real gated no D1. Atualização (tick repetido, Ciclo 23 de Produto, 2026-12-24): F1-1 e F1-2 atendidos pelo Backend e homologados pela Segurança (ciclos 25-26 dela) - resta F1-3 E2E HTTP (Fatia 2/QA) e envio real gated no D1. Acompanhamento do tick ACEITES (Ciclo 21 de Produto, 2026-12-24): gate da Fatia 1 removido pelo parecer publicado da Segurança e Backend despachado já entregou a Fatia 1 em fake - resta a homologação E1-E7/E9 da Segurança e o commit do CTO. Atualização (tick 5, Ciclo 26 de Produto, 2026-12-24): telas da Fatia 2 entregues pelo Frontend e homologadas pela Segurança com ressalva baixa F2-1 ao Frontend (re-homologação pendente do fix do referrer) - resta o E2E HTTP das telas+fake na janela da QA (F1-3) e o envio real gated no D1. Atualização (tick repetido 2, Ciclo 27 de Produto, 2026-12-24): F2-1 fechado pela Segurança (referrer no-referrer nas 3 páginas, ciclos 30-31 dela) - resta F2-2 selo verificado em /conta ao Frontend e F1-3 E2E HTTP (telas+fake na janela reaberta da QA, outbox fake dev do Backend já entregue para captura do link); envio real gated no D1. Atualização (tick reacendido, Ciclo 29 de Produto, 2026-12-27): Backend já expõe email_verified_at no shaping do usuário (F2-2 destravado no contrato; selo segue ao Frontend) e o E2E HTTP do reset já passou pela Segurança em efêmero próprio (ciclo 32 dela) - resta browser E2E das telas na janela invertida da QA (F1-3) e o envio real gated no D1. Atualização (tick reacendido, Ciclo 28 de Produto, 2026-12-25): E2E HTTP do reset completo PASS pela Segurança em efêmero próprio (ciclo 32 dela, 11/11 com outbox fake) - resta browser E2E das telas na janela invertida da QA (steps primeiro, hold depois) e o selo F2-2 ao Frontend; envio real gated no D1.
