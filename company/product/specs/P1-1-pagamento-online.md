# Spec P1-1 - Pagamento online (Pix/cartão)

Status: detalhada em 2026-12-24; implementação condicionada à decisão de provedor do Fundador/CEO · Autor: Head de Produto (CPO)
Prioridade: P1 · Roadmap: P1-1 (próxima spec após P1-8 na ordem de ataque) · Dependência decisória: provedor e credenciais (Fundador/CEO, BOARD: provedores pendentes do fundador, sem travar o P0)
Áreas: Produto, Backend, Frontend, Segurança, QA, Financeiro (novo dono de gateways/conciliação pela expansão do BOARD em 2026-12-24)

## 1. Problema

Hoje só existe pagamento presencial. Evidência lida em 2026-12-24:
- database/migrations/0001_commerce_schema.sql:19-20 prende o modelo ao balcão: status só held/paid/expired/cancelled (sem refunded) e payment_method só counter.
- lib/server/booking.ts:577 cria todo pedido com payment_method counter; o INSERT em 573-581 grava o total calculado no servidor (568-570, constantes FULL/HALF de hoje - preço configurável é P1-5).
- A única transição para pago é a do admin: settleOrder em lib/server/booking.ts:925-990 trava sessão e pedido (FOR UPDATE), expira vencidos, exige conferência documental de cada meia (971-979), grava paid/paid_at (981-984) e assentos sold (985-989).
- components/CheckoutForm.tsx:154 manda não informar dados de cartão ou Pix; linha 158 diz "Pagamento somente presencial na bilheteria. Esta página não processa Pix nem cartão".
- Nenhuma dependência de pagamento ou e-mail no package.json (grep sem match). BOARD, 2026-12-24: provedores de e-mail/pagamento pendem do fundador; deploy segue local até credenciais.

Efeito: quem está longe ou fora do horário abandona, a pré-reserva expira em 15 minutos (P0-2 vai mudar a janela, não este fluxo) e a equipe confirma pagamento pedido a pedido.

## 2. Objetivo

Compra 100% online sobre a pré-reserva já criada: cliente paga no ambiente hospedado do provedor (Pix e/ou cartão conforme a decisão do gate), o servidor confirma pelo webhook assinado e só então o pedido vira pago e os assentos sold. Balcão continua existindo para counter e para quem não pagar online.

## 3. Decisões e gates

- G1 (Fundador/CEO, bloqueia a implementação, não esta spec): escolher o provedor e os métodos da v1 (Pix, cartão ou ambos), com checkout hospedado. Critérios de comparação são tarefa do Financeiro (seção 7): métodos BR, webhook com assinatura e idempotência, sandbox, estorno por API, arquivo/API de conciliação, taxas e prazos, responsabilidade PCI/LGPD no hosted, suporte. Credencial só em variável de ambiente, nunca em arquivo ou log (ADR-0002). Enquanto G1 estiver aberto, nenhuma fatia de código de pagamento começa; a comparação do Financeiro pode correr em paralelo.
- D1. Fluxo sobre o pedido held existente: POST /api/pedidos cria a pré-reserva como hoje (com idempotência, limite de assentos e recuperação de conflito de P1-8 antes disso); sobre ela nasce uma tentativa de pagamento online. Não se cria pagamento sem pedido nem pedido sem reserva.
- D2. Valor é sempre o total_cents gravado no pedido, calculado no servidor. Valor vindo do cliente para a tentativa é ignorado para efeito de cobrança; divergência entre valor cobrado e total do pedido nunca marca pago (ver CA-3).
- D3. Assento só vira sold na confirmação do provedor processada em transação no servidor (mesmo regime de locks de settleOrder). Retorno de redirect do navegador nunca é prova de pagamento.
- D4. A tentativa de pagamento expira no máximo junto com o pedido held. Nova tentativa sobre o mesmo pedido held não expirado é permitida até o limite que o Backend/Financeiro fixarem contra abuso (proposta: 5 tentativas por pedido), cada uma com identificador próprio.
- D5. Webhook é a fonte da verdade financeira, com assinatura verificada, proteção contra replay e idempotência por evento/transação do provedor. A modelagem (registro de pagamento separado de status do pedido, novos valores de método/status) é do Backend com CTO/Financeiro; o comportamento exigido aqui não depende do desenho interno.
- G2 (Financeiro/Segurança/Fundador, bloqueia só a fatia de meia online): hoje a meia exige conferência documental na hora do pagamento de balcão (settleOrder:977-978). Pagar meia online antecipa o pagamento e empurra a conferência. Decisão exigida antes dessa fatia: (a) meia online só com declaração, conferência documental obrigatória no check-in antes da entrada; ou (b) v1 online só para inteira, meia segue no balcão com texto claro no checkout. A fatia de inteira não depende de G2.
- G3 (Financeiro/Fundador): política de cancelamento e estorno de pedido pago online (prazo antes da sessão, quem pode cancelar, quando o assento libera). A spec fixa o comportamento mínimo em D7/CA-9; os prazos são deles.

## 4. Fluxo

1. Cliente conclui a pré-reserva (held) como hoje. A tela de confirmação/reserva oferece "Pagar online" além do caminho presencial, com o prazo do hold visível (P0-2 manda nos textos da janela).
2. Ao escolher pagar online, o servidor cria a tentativa com valor do pedido, método escolhido e retorno hospedado do provedor; o cliente é levado só ao ambiente do provedor para digitar dado de pagamento. Nosso servidor e logs nunca recebem PAN/CVV.
3. O provedor confirma/recusa/expira e notifica por webhook. O servidor processa em transação: assinatura válida, evento novo, valor e pedido conferem, pedido ainda é o dono dos assentos. Pago confirmado vira pedido paid com paid_at e assentos sold, e o método/identificador da transação ficam registrados para conciliação.
4. Evento recusado/falhou: pedido continua held até expirar; cliente pode tentar de novo (D4) ou ir ao balcão no prazo.
5. Tentativa expirada sem captura: nada muda no pedido além da tentativa; vencido o hold, a expiração preguiçosa atual libera os assentos.
6. Captura confirmada depois que o pedido já expirou e os assentos foram vendidos a outra pessoa: nunca ressuscita o pedido nem toma assento de terceiro; inicia estorno automático e registra divergência para o Financeiro agir (contato com o cliente é de Suporte/Financeiro, fora desta spec).
7. Cancelamento de pedido pago online segue G3: somente papéis autorizados, estorno iniciado pela API do provedor, assento liberado apenas na confirmação do estorno (ou no instante que G3 definir por escrito), estados visíveis na reserva do cliente e no admin. Repetir cancelamento/estorno é idempotente.
8. Retorno do provedor ao site: a tela consulta o estado no servidor (com espera curta e nova consulta em "confirmando pagamento") e só comemora pago quando o servidor diz pago. URL adulterada com status=sucesso não muda nada.

## 5. Interações com outras specs

- P0-2 (hold): o cronômetro do pagamento online é o expires_at do pedido; textos e botões usam a janela real de P0-2, nunca "15 minutos" fixo.
- P1-8 (conflito): pagamento só existe depois do held criado; nada muda na recuperação.
- P1-5 (preço configurável): a tentativa usa o total gravado no pedido; mudar preço depois não altera cobrança já criada.
- P1-2 (e-mail transacional): recibo por e-mail entra quando houver provedor de e-mail; a v1 exige confirmação na tela e em /reserva/[id], não depende dele.
- P0-3 (pedidos x ingressos): pedido pago conta igual nos quatro campos qualquer que seja o método; a participação online é métrica separada (seção 8), nunca um quinto rótulo de ingressos.

## 6. Experiência

- Escolha explícita na confirmação: "Pagar online agora" e "Pagar na bilheteria", com prazo do hold nas duas opções. Sem método online desabilitado em silêncio: se um método estiver fora da v1 (G1), ele simplesmente não aparece como promessa.
- Estados nomeados para o cliente: aguardando pagamento, pagamento confirmado, pagamento recusado (com nova tentativa), prazo expirado (com voltar à sessão), estorno em andamento/concluído.
- CheckoutForm atualiza o texto de consentimento: dado de cartão/Pix é digitado somente no ambiente do provedor; nome/telefone seguem para criar e localizar a reserva. A página /privacidade descreve o processador quando G1 fechar (tarefa de conteúdo com Segurança).
- Admin: pill mostra pedido retirado/pago como hoje, com método visível no detalhe (balcão ou online) quando o Backend expuser; ação de marcar pago do balcão fica bloqueada para pedido com tentativa online pendente (evitar pagamento duplicado).

## 7. Tarefas executáveis

Financeiro:
- FIN-1. Comparação de provedores pelos critérios de G1 e recomendação ao CEO/Fundador, sem credenciais. Aceite: decisão registrada para destravar a Fatia 2.
- FIN-2. Políticas de G2 (meia online) e G3 (cancelamento/estorno) por escrito, com Segurança. Aceite: CA-7, CA-9 executáveis.

Backend:
- B1. Migração e modelo: expandir payment_method para além de counter e registrar tentativa/transação (método, provedor, identificador da transação único, valor em centavos, estado do pagamento, criado/confirmado em), sem quebrar pedidos counter existentes nem as consultas de P0-3. Aceite: CA-1, CA-13.
- B2. Criar tentativa de pagamento: rota autenticada por mesma origem quando houver sessão ou token do pedido conforme o desenho do CTO, rate limit, valor do pedido (D2), expiração ≤ hold (D4), resposta só com a URL/identificador hospedado do provedor. Aceite: CA-1, CA-2, CA-6.
- B3. Webhook: verificação de assinatura sobre o corpo bruto, janela anti-replay do provedor, idempotência por evento/transação, processamento transacional com locks de pedido/sessão no padrão de settleOrder, conferência de valor/pedido/método, apenas depois marca paid+sold e grava paid_at. Aceite: CA-1, CA-3, CA-4, CA-5.
- B4. Estorno e cancelamento online conforme G3, idempotentes, com liberação de assento no momento definido em G3. Aceite: CA-9.
- B5. Conciliação: exportação pedido x transação (identificador do provedor, método, valor, estado, datas) em CSV no admin, sem dado de cartão. Aceite: CA-10.
- B6. Bloquear mark-paid de balcão para pedido com tentativa online pendente/confirmada, mantendo o caminho counter intacto. Aceite: CA-8.

Frontend/UX:
- F1. Escolha pagar online x balcão na confirmação, criação da tentativa e ida ao hosted; proibido coletar número de cartão/Pix em componente nosso. Aceite: CA-1, CA-2, CA-11.
- F2. Retorno com consulta de estado ao servidor e estados de pagamento da seção 6; sucesso só com servidor confirmando. Aceite: CA-12.
- F3. Textos de consentimento, prazo do hold (P0-2) e método no admin/reserva. Aceite: CA-8, CA-12.

Segurança: revisão de segredo em ambiente, assinatura/replay do webhook, logs sem PAN/segredo/payload sensível, rate limits de tentativa e de webhook abusivo, página /privacidade. Aceite: CA-11. (Revisão é da cadeira Segurança sobre a entrega; esta spec não implementa nada.)

QA:
- Q1. Sandbox do provedor escolhido cobrindo CA-1 a CA-10, incluindo webhook repetido, assinatura inválida, valor divergente e expiração com captura tardia (transação sintética no nível que o provedor permitir). Aceite: CA-1 a CA-10.
- Q2. Regressão counter: E2E/UI de compra presencial, mark-paid, cancelamento e check-in como hoje; suíte lint/tipos/unit/E2E/UI com runtime só em porta 3100+ encerrando o que abrir. Aceite: CA-8, CA-14.

## 8. Critérios de aceite

- CA-1. Inteira paga online no sandbox: held criado, tentativa com o total do pedido, webhook assinado confirmado, pedido paid com paid_at, assentos sold, método online visível no admin e na reserva - sem ação da equipe.
- CA-2. Métodos da v1 decididos em G1 funcionam (Pix e/ou cartão); método fora da v1 não é prometido na UI.
- CA-3. Valor adulterado na tentativa ou divergente no webhook não marca pago; divergência fica registrada para conciliação, sem dado de cartão.
- CA-4. Webhook repetido (mesmo evento/transação) e replay antigo não duplicam transição, estorno nem logs de sucesso; assinatura inválida não altera pedido.
- CA-5. Expiração: tentativa expirada sem captura libera o hold no vencimento; captura confirmada após expiração com assentos revindados a terceiro gera estorno automático e não toca o pedido novo.
- CA-6. Pagamento recusado mantém o held até o prazo e permite nova tentativa dentro do limite de D4; estourado o limite, resta o balcão dentro do prazo.
- CA-7. Meia online conforme G2 registrado: ou conferência documental no check-in antes da entrada com bloqueio educado sem documento, ou v1 só inteira online com texto claro e meia funcionando no balcão. Sem meio-termo silencioso.
- CA-8. Regressão de balcão: counter segue criando, marcando pago (com prova de meia) e cancelando como hoje; pedido online não aceita mark-paid manual.
- CA-9. Cancelamento/estorno de pago online conforme G3: idempotente, estados visíveis, assento liberado no momento de G3, sem liberar antes de o estorno existir.
- CA-10. Conciliação CSV do sandbox bate pedido x transação em identificador, método, valor e estado, com divergências listadas; nenhum campo de cartão no arquivo.
- CA-11. Segurança: nenhum PAN/CVV/segredo em servidor, log, evento ou repositório; webhook com assinatura e replay testados; segredo só em ambiente.
- CA-12. Retorno adulterado (status=sucesso na URL) não exibe pago; a tela só confirma após o servidor responder paid, e o pendente diz "confirmando pagamento" sem perder o pedido.
- CA-13. Relatórios de P0-3 seguem corretos somando counter + online; participação online sai de consulta própria de Dados, sem misturar com ingressos/pedidos.
- CA-14. Suíte verde no sandbox + regressão (lint, tipos, unit, E2E, UI) executada pela QA com evidência de linhas novas no log.

## 9. Métrica

- Participação online: pedidos pagos online divididos pelos pedidos pagos no período (método vem de B1; leitura de Dados).
- Conversão pré-reserva para pago por coorte (METRICS.md), separando counter e online como diagnóstico.
- Receita online por semana em centavos (GUID regime de caixa de Dados), taxa de recusa/falha de tentativa, tempo mediano tentativa para pago, webhook divergente por semana (meta operacional: zero divergência sem dono no dia seguinte).
- Sem meta numérica de participação antes de 4 semanas de base.

## 10. Não-objetivos da v1

- Guardar cartão, tokenização própria, pagamento parcial, divisão entre pagadores, assinatura/renovação automática.
- Confirmar pagamento offline ou por print do cliente.
- Mudar preço (P1-5), hold (P0-2) ou conflito de assento (P1-8).
- Escolher o provedor nesta spec: G1 é decisão do Fundador/CEO com recomendação do Financeiro.

## 11. Fatiamento

- Fatia 1 (decisão): FIN-1 + G2/G3 registrados. Nenhum código.
- Fatia 2 (Backend): B1+B2+B3+B6 em sandbox, só inteira.
- Fatia 3 (Frontend/UX): F1+F2+F3 inteira online ponta a ponta.
- Fatia 4 (estorno/meia): B4+B5 conforme G2/G3, meia online se G2(a), conciliação no admin.
- Fatia 5 (QA/Segurança/Dados): Q1+Q2, revisão de Segurança (CA-11) e consultas de participação online (CA-13).
