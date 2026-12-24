# Spec P1-8 - Recuperação de conflito no checkout

Status: detalhada em 2026-12-24; pronta para fatiamento Backend/Frontend/UX/QA · Autor: Head de Produto (CPO)
Prioridade: P1 · Roadmap: P1-8 · Dependências: UX (painel/mapa), contrato de erro do Backend revisado pelo CTO
Áreas: Frontend, Backend, UX/UI, QA, Produto (dona desta spec)

## 1. Problema

Entre a escolha do assento e o envio do checkout, outra pessoa pode reservar o mesmo lugar. Hoje o cliente perde a seleção e recomeça.

Evidência lida em 2026-12-24 (linhas podem derivar com edições de outras áreas):
- components/SeatPicker.tsx:27-40 busca o mapa uma vez ao montar e zera a seleção (linha 38); linha 83 empurra a escolha para /ingressos por URL.
- components/TicketChooser.tsx:37-52 confere disponibilidade ao montar; se um assento foi tomado, só mostra erro para voltar e escolher outros (linha 50). A prova de meia é exigida por assento nas linhas 116-120.
- components/CheckoutForm.tsx:46 lê os itens da URL como constante (sem estado); não busca o mapa. No envio (83-99), em resposta não-ok só faz setError(result.message) e ignora o código do erro. Não há mapa, marcação de perda nem substituto na mesma tela.
- lib/server/booking.ts:521-522 é o conflito real: SEATS_UNAVAILABLE 409 com mensagem "Atualize o mapa e escolha outros." A cota de meia estoura em 531-532 (HALF_QUOTA_EXCEEDED 409). Vendas encerradas: 477-478 (SALES_CLOSED 410). A checagem de idempotência (494-508) vem antes da checagem de assentos (521) e o INSERT só ocorre em 540-545, dentro da transação.
- lib/server/errors.ts:1-10 (AppError) e lib/server/security.ts:245-248 (errorResponse) expõem hoje só erro e message; não há campo de detalhes para listar assentos indisponíveis.
- GET /api/sessoes/[id]/assentos já é a fonte canônica de mapa: lib/server/booking.ts:397-425 devolve seats com available e halfTicketsRemaining, expirando holds vencidos de forma preguiçosa. Nenhum GET novo é necessário para a recuperação.

## 2. Objetivo

Conflito resolvido na mesma tela do checkout, sem recomeçar: mapa atualizado, assentos perdidos marcados, demais mantidos, substitutos escolhidos pelo cliente e novo envio explícito. O servidor continua sendo a autoridade: nenhuma pré-reserva parcial é criada em silêncio.

## 3. Decisões de produto (travadas nesta spec)

- D1. Recuperação sempre na tela do checkout, acionada só por ação do cliente. Proibido reenvio automático e proibida substituição automática de assento.
- D2. Substitutos são de 1 para 1: no máximo tantos quantos os perdidos, total nunca maior que o original nem que o limite global de 10 por pedido. Se o cliente não repuser, pode concluir só com os assentos mantidos, desde que reste ao menos 1.
- D3. Assento mantido preserva tipo (inteira/meia) e, no caso de meia já provada na etapa de ingressos, a prova já feita. Dados do comprador e aceite de dados digitados são preservados durante toda a recuperação.
- D4. Substituto nasce inteira por padrão. Meia só com confirmação explícita de elegibilidade por assento na própria recuperação (mesma regra de TicketChooser) e só enquanto houver halfTicketsRemaining no mapa novo além das meias mantidas.
- D5. Idempotência: após resposta HTTP definitiva de conflito (409 SEATS_UNAVAILABLE ou HALF_QUOTA_EXCEEDED, onde a transação falhou antes do INSERT), um novo envio com payload alterado usa chave nova. Após erro de rede ou resultado desconhecido, proibido trocar a chave: repetir exatamente o mesmo payload com a mesma chave. Esta regra depende da garantia B2 (seção 7) testada pelo Backend.
- D6. O Backend enriquece o 409 com unavailableSeats quando disponível, mas o Frontend não depende só disso: o mapa exibido vem sempre de nova busca ao GET canônico de assentos, que também recarrega halfTicketsRemaining.
- D7. A recuperação pode se repetir se o substituto for tomado antes do reenvio (novo ciclo com mapa novo), sempre por ação do cliente. Nunca é um loop automático.
- D8. Fora de escopo desta entrega: sugestão automática de assento vizinho, criação parcial silenciosa no servidor, prorrogação do hold (isso é P0-2) e persistência da seleção fora da tela (sessionStorage).

## 4. Fluxo

1. Envio inicial falha com 409 SEATS_UNAVAILABLE. O formulário sai do estado de envio, mantém comprador, aceite e itens, e abre o painel "Alguns assentos não estão mais disponíveis".
2. O painel busca GET /api/sessoes/[id]/assentos (cache no-store, como nos componentes atuais). Enquanto busca, mostra estado de carregamento; os itens originais ficam intocados.
3. Com o mapa novo, calcula: perdidos = itens cujo assento está indisponível ou ausente no mapa; mantidos = itens ainda disponíveis. Ausente do mapa é tratado como perdido, com texto distinto de "reservado por outra pessoa".
4. Exibe o mapa atualizado na mesma tela: perdido marcado como não disponível (texto, não só cor), mantido como sua escolha preservada, demais disponíveis livres para substituição até o limite de D2.
5. Cliente escolhe substitutos (tipo e prova conforme D4), vê o total estimado recalculado, e envia de novo explicitamente. Os assentos perdidos nunca entram no payload do reenvio.
6. Sucesso segue o caminho atual (confirmação/comemoração). Novo 409 definitivo reabre o ciclo no passo 2 com o mapa então vigente; na segunda ocorrência seguida, o texto reforça "outra pessoa reservou primeiro" e mantém o mesmo caminho de escolha.
7. Falha ao buscar o mapa: painel de erro com botão "Tentar carregar o mapa de novo"; seleção original intacta e reenvio cego desabilitado até o mapa carregar ou o cliente voltar pelo link existente para a etapa de ingressos (que deve refletir os itens correntes mantidos mais substitutos já escolhidos).

## 5. Taxonomia de erros (mensagem e ação por código)

| Código HTTP | Gatilho no servidor | O que o cliente vê | Ação | Reenvio |
|---|---|---|---|---|
| SEATS_UNAVAILABLE 409 | Assento ocupado (booking.ts:522) | Painel de recuperação com perdidos nomeados | Escolher substitutos ou seguir com os mantidos | Sim, com D5 e payload sem perdidos |
| HALF_QUOTA_EXCEEDED 409 | Sem cota de meia (booking.ts:532) | Painel informa quantas meias restam no mapa novo | Converter para inteira, remover o excesso de meias ou voltar | Sim, com D5 |
| IDEMPOTENCY_CONFLICT 409 | Mesma chave, dados diferentes (booking.ts:497) | "Sua solicitação anterior pode já ter sido concluída. Não use estes dados de novo." | Ver minhas reservas ou recomeçar com chave nova explícita pela volta ao mapa | Não automático |
| SALES_CLOSED 410 | Início iminente ou encerrado (booking.ts:478) | "As reservas online encerraram para esta sessão." | Voltar à programação | Não |
| RESERVATION_EXPIRED 410 | Reuso de pedido expirado/cancelado (booking.ts:500) | "Esta pré-reserva expirou. Inicie uma nova reserva." | Voltar ao mapa da sessão | Só como reserva nova |
| INVALID_SEATS 400 | Assento fora da sessão (booking.ts:519) | Trata como perdido no mapa novo | Recuperação igual à de SEATS_UNAVAILABLE | Sim, com D5 |
| RATE_LIMITED 429 | Abuso (security.ts:194) | "Muitas tentativas. Aguarde alguns minutos e tente de novo." Seleção e dados preservados | Tentar de novo depois | Só o mesmo payload/mesma chave |
| Rede/5xx | Indeterminado | Manter a mensagem atual de repetição segura | Tentar de novo | Só o mesmo payload/mesma chave |

## 6. Experiência e acessibilidade

- Foco vai ao título do painel de recuperação ao abrir (heading com tabindex -1) e um resumo em aria-live polite anuncia quantos assentos foram perdidos, quantos mantidos e quantos substitutos faltam/escolhidos a cada mudança.
- Botões de assento seguem o padrão semântico de SeatPicker.tsx:111-114 (aria-pressed e rótulo com fileira, assento e estado). Perdido nunca é só cor: o rótulo diz reservado ou vendido, e o resumo lista os códigos perdidos em texto.
- Ordem de teclado: resumo, mapa, prova de meia dos substitutos, total, ações. Jornada de recuperação completa só por teclado.
- ≤360 px sem rolagem horizontal, alvos de toque no padrão atual do mapa; detalhamento visual (extrair mapa reutilizável de SeatPicker ou lista equivalente) é tarefa de UX/Frontend, sem mudar o comportamento desta spec.
- Textos de hold ("15 minutos") não mudam nesta entrega: pertencem a P0-2, já aprovada pelo CEO. Não misturar os dois diffs.

## 7. Tarefas executáveis

Backend:
- B1. Incluir details opcional no erro SEATS_UNAVAILABLE com unavailableSeats (códigos ordenados, sem dados pessoais) e, se o formato de AppError for estendido, manter retrocompatibilidade de quem lê só erro/message. Contrato revisado pelo CTO em company/architecture/CONTRACTS.md. Aceite: CA-1, CA-11.
- B2. Provar por teste que SEATS_UNAVAILABLE e HALF_QUOTA_EXCEEDED fazem rollback total: zero pedidos, zero itens, zero assentos em held dessa tentativa, e a chave de idempotência dessa tentativa não fica vinculada (reenvio alterado com chave nova funciona; payload idêntico repetido continua retornando o pedido criado). Aceite: CA-5.
- B3. Não criar endpoint novo de mapa: GET de assentos atual já expira holds e devolve halfTicketsRemaining. Backend confirma esse contrato no relatório do ciclo. Aceite: CA-2, CA-4.

Frontend (com UX):
- F1. Tornar os itens do checkout um estado inicializado pela leitura atual da URL, preservar comprador/aceite, e ramificar o erro por código lido da resposta. Aceite: CA-3, CA-7.
- F2. Painel de recuperação: busca o mapa canônico, calcula perdidos/mantidos, exibe mapa atualizado, limita substitutos por D2/D4, recalcula o total estimado e monta payload somente com mantidos mais substitutos. Aceite: CA-1 a CA-4, CA-6, CA-10.
- F3. Regra de chave de D5 na prática: girar a chave só após 409 definitivo com payload alterado; nunca após falha de rede. Aceite: CA-5.
- F4. Taxonomia da seção 5 para 410, 429, IDEMPOTENCY_CONFLICT e falha do GET do mapa com botão de nova tentativa. Aceite: CA-7, CA-8.
- F5. Acessibilidade da seção 6 e link Voltar da tela refletindo a seleção corrente ao sair da recuperação. Aceite: CA-9, CA-10.

UX/UI:
- X1. Especificar o painel e os estados do mapa (perdido, mantido, substituto, indisponível) e o foco/aria-live da seção 6. Aceite: CA-9.
- X2. Validar ≤360/768/1280 sem overflow horizontal na jornada recuperada. Aceite: CA-10.

QA:
- Q1. E2E/API: corrida de dois clientes pelo mesmo assento (o scripts/e2e.mjs já prova uma 2xx e um 409 na API; falta a recuperação pela UI). Aceite: CA-1, CA-4.
- Q2. UI no navegador real (scripts/ui-check.mjs): conflito simulado entre a escolha e o envio, recuperação completa, cota de meia e taxonomia. Linhas novas PASS/FAIL no log. Aceite: CA-1 a CA-10.
- Q3. Regressão do caminho feliz e das etapas de assentos/ingressos, mais lint, tipos e suíte unitária existentes. Aceite: CA-12.

## 8. Critérios de aceite

- CA-1. Dois clientes disputam o mesmo assento: quem perde continua no checkout, vê o perdido marcado no mapa atualizado, mantém os demais e o que digitou, escolhe substituto e conclui com exatamente um pedido criado.
- CA-2. Todos os assentos perdidos: a recuperação permite escolher até o total original em substitutos ou voltar ao mapa; nenhuma tentativa falha com 409 cria pedido, item ou hold.
- CA-3. O payload de reenvio nunca contém assento perdido segundo o mapa recém-buscado (verificado por contagem de pedidos criados e pelo retorno do servidor).
- CA-4. Substituto tomado antes do reenvio gera segundo ciclo de recuperação com mapa novo, mantidos preservados, sem reenvio automático.
- CA-5. Idempotência: 409 definitivo com payload alterado e chave nova conclui uma única vez; resultado desconhecido repetido com mesmo payload e mesma chave retorna o mesmo pedido (reused), sem duplicar.
- CA-6. Meia na recuperação: substituto em meia exige confirmação por assento e cota no mapa novo; sem confirmação ou sem cota, a opção fica bloqueada; estouro no servidor cai na taxonomia HALF_QUOTA_EXCEEDED sem criar pedido.
- CA-7. 410/RATE_LIMITED/IDEMPOTENCY_CONFLICT mostram mensagem e ação da seção 5; 429 e falha de rede preservam seleção e dados e nunca giram a chave.
- CA-8. Falha ao carregar o mapa novo mostra nova tentativa e não permite reenvio cego; a seleção original permanece intacta.
- CA-9. Acessibilidade: foco no painel, anúncio do resumo, rótulos de assento com estado, conclusão só por teclado, perdido identificável sem cor.
- CA-10. Responsivo 360/768/1280 sem overflow horizontal na tela de recuperação.
- CA-11. Detalhes do erro e qualquer evento/log novo não contêm nome, telefone, e-mail nem código de reserva; unavailableSeats contém só códigos de assento.
- CA-12. Regressão: compra feliz, SeatPicker e TicketChooser seguem como hoje; textos de hold de 15 minutos intocados (P0-2 cuida disso).

## 9. Métrica

- Conflito no checkout: tentativas POST /api/pedidos com 409 SEATS_UNAVAILABLE por semana (interino: contagem agregada de status no servidor, sem PII; definitivo: evento de P0-1 quando a taxonomia do Growth for estendida, só contagens e categoria, nunca código de assento).
- Recuperação: conflitos que terminam em pedido criado na mesma sessão de checkout, divididos pelos conflitos; abandono pós-409 é o complemento. Sem meta numérica antes de 4 semanas de linha de base (revisar o guardrail atual em company/product/METRICS.md com Dados).

## 10. Fatiamento

- Fatia 1 (Backend): B1+B2, contrato do erro e garantia de rollback testada.
- Fatia 2 (Frontend/UX): F1+F2+F3+F5+X1 só para SEATS_UNAVAILABLE.
- Fatia 3 (Frontend/UX/QA): F4 (cota de meia, 410, 429, IDEMPOTENCY_CONFLICT, falha de GET) e X2.
- Fatia 4 (QA): Q1+Q2+Q3 cobrindo CA-1 a CA-12, com evidência no relatório da QA.

## 11. Aberto (não bloqueia a Fatia 1)

- CTO: formato final de details no erro (estender AppError ou responder pela rota) e registro no CONTRACTS.md.
- UX/Frontend: extrair o mapa de SeatPicker para reuso ou montar lista de substitutos equivalente; a spec manda o comportamento, não o arquivo.
- P0-1/Growth: nome do evento de conflito na allowlist quando o funil entrar; até lá vale a contagem interina da seção 9.

## 12. Despacho INC-2/M8 do Suporte (aprovado por Produto em 2026-12-24, gated)

Fonte: company/inbox/ceo/suporte.md (seção INC-2 FORMAL) e company/suporte/SIMULACAO-INC2-CONFLITO-ASSENTO.md. Despacho do CEO no BOARD (20:03Z): FAQ-conflito aprovável como draft gated no P1-8 ao vivo; M8 entra na fila de implementação do P1-8.

- FAQ-conflito APROVADO COMO DRAFT, com dois ajustes de Produto: (a) trocar o prazo fixo do texto proposto ("pré-reserva de 15 min") por prazo dinâmico - quem manda é o hold vigente (P0-2), nunca texto fixo de minutos; (b) trocar "Nada é cobrado até concluir" por cobrança só na bilheteria após concluir (o pagamento online é P1-1, ainda não ao vivo). Texto aprovado: "**Dois tentaram o mesmo assento. E agora?** Quem confirma primeiro fica com a pré-reserva até o prazo mostrado na tela. Se o conflito aparece no fim, o site atualiza o mapa na mesma tela: seus outros assentos continuam marcados e você escolhe substitutos. Você só paga na bilheteria depois de concluir a pré-reserva." Gate: publicar SÓ quando a P1-8 estiver ao vivo (Fatias 1-4 e CA-1 a CA-12 verdes); antes disso vale o comportamento atual (voltar ao mapa). Publicação é do Frontend/Suporte na /ajuda, com o texto acima sem reintroduzir prazo fixo.
- Microcopy M8 despachada ao Frontend (Fatia 2, com UX): título "Um assento foi reservado por outra pessoa", corpo "Atualizamos o mapa: seus outros assentos continuam marcados. Escolha substitutos e reserve de novo — nada é cobrado até concluir." e botão "Escolher substitutos". Ajustes de integração: título com concordância pelo número de perdidos (um/N assentos) e o botão nomeia a ação de substituir; o envio final continua sendo a ação de reservar da seção 4 (o cliente também pode concluir só com os mantidos, D2). A microcopy entra ao vivo junto com o painel de recuperação - não antes.
- Intake INC-2 (macro10 do Suporte: etapa, mensagem literal, hora, tentativa, cadeira marcada) segue com CEO/QA para triagem; não é tarefa desta spec além do texto M8.
