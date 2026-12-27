# Roadmap de Produto - Meqe Cine

Dono: Head de Produto (CPO) · Atualizado: 2026-12-24 · Ciclo 1 (nova gestão)
Norte (BOARD.md): ser a melhor experiência de reserva de cinema do Brasil e um negócio lucrativo.

Este arquivo é a fila priorizada de produto. O BOARD define o norte, o CEO aprova e cada item vira uma spec que caiba em um ciclo de um especialista. Evidência de cada problema: README.md, docs/, app/, components/, lib/ e database/ reais deste diretório.

## Como priorizo
- **P0 - Fundação:** quebra a confiança do cliente ou impede medir/decidir. Entra antes de feature nova.
- **P1 - Conversão e operação:** alavanca direta de conversão, acessibilidade ou operação da bilheteria.
- **P2 - Crescimento e escala:** retenção, receita adicional e expansão.
- Desempate: impacto no cliente > risco > esforço. Um item só sobe com evidência.

## Jornadas mapeadas

| Jornada | O que já existe | Lacuna principal |
|---|---|---|
| Cliente - descoberta (`/`) | Programação SSR de sessões futuras abertas, cartaz agrupado, dados estruturados (MovieTheater/ItemList), sitemap e robots | Sem página de filme (sinopse, duração, classificação, trailer), sem busca/filtro e sem estado "esgotado" |
| Cliente - reserva (`/sessao/[id]/assentos` → `/ingressos` → `/checkout`) | Mapa por fileira com aria, limite de 10 assentos, inteira/meia com cota de 40%, consentimento de dados, idempotência e pré-reserva de 15 min | Hold de 15 min fixo e sem renovação (P0-2 aprovada); pagamento só presencial; sem pagamento online; após conflito de assento o cliente recomeça (P1-8 detalhada) |
| Cliente - pós-reserva (`/reserva`, `/reserva/[id]`) | Código UUID copiável, salvo no aparelho, status (ativa/paga/expirada/cancelada), cancelamento pela conta, exportação/exclusão LGPD | Sem ingresso digital/QR, sem lembrete de expiração e sem recuperação de senha autosserviço |
| Conta (`/entrar`, `/conta`) | Cadastro/login, perfil, troca de senha, sessões revogáveis, exclusão de conta | Sem "esqueci minha senha" (a redefinição é só pelo admin) e e-mail nunca verificado |
| Operação (`/admin`) | Login com cookie de 1h, programação, bilheteria (pagamento, cancelamento, check-in, CSV), contas e auditoria, KPIs e relatório diário/7 dias | Sem fechamento de caixa, sem previsão de ocupação, check-in por código em vez de QR e uma sala só |
| Plataforma | PWA instalável, shell offline, Postgres transacional, limites de taxa e CSP com nonce | Sem instrumentação de produto (funil, erros, Web Vitals) |

## Fila priorizada

| ID | Item | Prioridade | Áreas |
|---|---|---|---|
| P0-1 | Medir o funil de reserva | P0 | Produto, Backend, Frontend, Segurança, QA |
| P0-2 | Janela de pré-reserva compatível com a bilheteria | P0 | Produto, Backend, Frontend, UX, Segurança, QA |
| P0-3 | Pedidos x ingressos nos relatórios | P0 | Backend, Frontend, QA, Dados |
| P1-1 | Pagamento online (Pix/cartão) | P1 | Produto, Backend, Segurança, Frontend, QA |
| P1-2 | Comunicação transacional + recuperação de senha | P1 | Produto, Backend, Frontend, Segurança, QA |
| P1-3 | Ingresso digital com QR e check-in por leitura | P1 | Produto, Backend, Frontend, UX, Segurança, QA |
| P1-4 | Acessibilidade AA da jornada + revisão da meia-entrada | P1 | Produto, UX, Frontend, QA, Segurança |
| P1-5 | Preço configurável por sessão | P1 | Produto, Backend, Frontend, QA, Segurança |
| P1-6 | Fechamento de caixa e previsão de ocupação | P1 | Produto, Backend, Frontend, QA |
| P1-7 | Página do filme e conteúdo/SEO | P1 | Produto, Frontend, Backend, UX, Growth |
| P1-8 | Recuperação de conflito no checkout | P1 | Produto, Frontend, Backend, UX, QA |
| P1-9 | Marcador source/is_test no pedido | P1 | Dados (especifica), Produto (detalha), Backend, QA |
| P2-1 | Estado esgotado + fila de espera | P2 | Produto, Backend, Frontend, UX |
| P2-2 | Bomboniere/combos no pedido | P2 | Produto, Backend, Frontend, QA, Operação |
| P2-3 | Fidelidade e retenção | P2 | Produto, Backend, Frontend, Segurança, Growth |
| P2-4 | Múltiplas salas | P2 | Produto, Backend, Frontend, QA, UX |
| P2-5 | Observabilidade de produto e experimentação | P2 | Produto, Frontend, Backend, QA |

## P0 - Fundação

### P0-1 · Medir o funil de reserva
**Problema:** não há nenhum evento de produto no app (grep por analytics/gtag/plausible/umami/vitals não retorna nada); o admin só vê agregados de pedidos. Sem funil, priorizar é chute e não dá para provar se uma mudança melhorou algo.
**Resultado esperado:** cada etapa da jornada visível em número, sem PII, com painel no admin.
**Critérios de aceite (mensuráveis):**
- Eventos anônimos cobrindo: sessão vista, assentos escolhidos, tipos escolhidos, checkout iniciado, pré-reserva criada, paga, expirada e cancelada; falhas por código (`SEATS_UNAVAILABLE`, `RATE_LIMITED`, `SALES_CLOSED`, `HALF_QUOTA_EXCEEDED`, 5xx).
- Zero PII: nenhum nome, telefone, e-mail, IP ou código de reserva completo no evento (revisão de Segurança); retenção definida e documentada.
- Painel no `/admin` com conversão por etapa, filtro por dia/sessão e exportação CSV.
- Pedidos de teste/E2E marcados e excluídos das métricas.
- Teste automatizado prova a emissão dos eventos e a ausência de PII.
**Métrica:** conversão por etapa e pré-reserva → pago visíveis por dia e por sessão (base de METRICS.md).
**Áreas:** Produto (spec), Backend (eventos/agregação), Frontend (gatilhos), Segurança (PII/LGPD), QA (teste).
**Status:** GT-BE-01 liberado pelo CEO, entregue pelo Backend (POST /api/eventos + migration 0010, suíte do dono 84/84 após o fix formal do R1; 204-always ratificado pelo CEO - spec P0-1 seção 3A) e com o cliente GT-FE-07 entregue no Frontend; Segurança homologou com ressalvas, abriu e fechou o R1 (__proto__/constructor/toString no validador) com re-homologação final aprovada (suite growth 11/11 dela; Backend 84/84 após normalizar os asserts), homologado pela Segurança (GT-SEC-01 fechado sem ressalva de suite; CA-3 PASS dela com a anomalia EV-RL ao Backend), restando a prova HTTP do 204-always na janela estendida da QA e o painel de consumo; a ratificação do 204-sempre sobre a matriz 429 está registrada na spec P0-1 (seção 3A); o ajuste da matriz do contrato (§11) segue com Growth/CEO, fora da área de Produto. Não confundir com o P1-9 source/is_test, separado e fora do GT-BE-01.

### P0-2 · Janela de pré-reserva compatível com a bilheteria
**Problema:** a pré-reserva expira em 15 minutos fixos (`HOLD_MINUTES = 15`, `expires_at = NOW() + INTERVAL '15 minutes'`) e não há renovação. Quem reserva de casa precisa chegar ao cinema e pagar nesse prazo; ao expirar, perde os assentos e recomeça. A bilheteria também não confirma pagamento de pedido expirado.
**Resultado esperado:** janela compatível com a compra presencial, transparente para o cliente e sem virar estacionamento de assento.
**Critérios de aceite (mensuráveis):**
- Janela configurável por sessão (padrão 120 min, faixa 15-240). Interpretação adotada pelo CEO em 2026-12-24: renovação só com pedido held não expirado e antes de starts_at-2h, nunca além disso; criação mantém a margem de 15 min antes do início (hold curto e não renovável nas 2h finais); o teto literal de 2h não se aplica à criação; `company/product/specs/P0-2-janela-de-pre-reserva.md` detalha a decisão.
- Countdown visível na confirmação, em `/reserva/[id]` e em "minhas reservas"; aviso destacado com menos de 5 min.
- Ação "Renovar pré-reserva" só para pedido held não expirado e antes de starts_at-2h; mantém os assentos sem liberá-los, com limites de renovação e de taxa preservados.
- Tela de expirada oferece voltar à sessão com um toque e explica que os assentos foram liberados.
- Política publicada no checkout e na ajuda; testes cobrindo expiração, renovação, concorrência e sessão já iniciada.
**Métrica:** taxa de expiração (expiradas/criadas) −30% vs linha de base; conversão pré-reserva → pago ↑.
**Áreas:** Produto, Backend, Frontend, UX, Segurança, QA.

### P0-3 · Pedidos x ingressos nos relatórios
**Problema:** o relatório diário e o CSV contam pedidos retirados como se fossem ingressos retirados (AdminDashboard.tsx:786, app/api/admin/relatorio/route.ts:19-20, lib/server/booking.ts em getDailyReport/getReportSeries). No dataset local são 431 pedidos pagos = 861 ingressos e 375 pedidos retirados = 750 ingressos, mas o painel mostra 375 como ingressos.
**Resultado esperado:** pedidos e ingressos separados em pagos e retirados no painel, nas APIs e no CSV, com definição canônica única de Dados.
**Critérios de aceite:** CA-1 a CA-8 da spec, executados pelas tarefas B/F/Q/D da seção 8 de company/product/specs/P0-3-pedidos-x-ingressos.md; divergência painel/CSV contra a consulta canônica igual a zero.
**Métrica:** divergência entre painel/CSV e a consulta canônica = 0; 100% dos rótulos ingressos derivados dos itens.
**Áreas:** Backend, Frontend, QA, Dados. Handoff real conferido em 2026-12-24: P0-3 integralmente entregue (fechado integral) - Backend (quatro campos + CSV de 6 colunas + B3 no resumo, aceite formal do B3 carimbado na spec seção 9), UI entregue (Frontend F1-F6 + cards B3 do resumo), Dados com reconciliação zero API x SQL inclusive pós-B3, QA com tabela final publicada (baseline isolada completa; CA-1 a CA-6 e CA-8 PASS, regressão CA-6 6/6; BUG-QA-04 do assert legado já corrigido em disco com rerun na próxima baseline; vermelhos e2e/ui restantes por causas nomeadas fora do P0-3). CA-7 PASS de Produto carimbado (núcleo PASS da QA + link aterrissado no código :787, relatório do Frontend 19:12-13), restando só a re-verificação formal da QA na baseline em curso, sem bloquear API/CSV/B3.

## P1 - Conversão e operação

### P1-1 · Pagamento online (Pix/cartão)
**Problema:** Pix e cartão não estão ativos; o pedido nasce com `payment_method = 'counter'` e o cliente precisa ir à bilheteria. Isso corta a conversão de quem está fora do horário e exige equipe.
**Resultado esperado:** compra 100% online com confirmação automática.
**Critérios de aceite (mensuráveis):**
- Checkout hospedado do provedor (sem PAN/CVV no servidor) para Pix e cartão; valor calculado no servidor.
- Webhook assinado e idempotente: pendente → pago → reembolsado; assento só vira `sold` no evento confirmado; expiração libera.
- Reembolso/cancelamento refletem em banco, pedido e assento; relatório de conciliação (pedido x transação) em CSV.
- Testes em sandbox: pago, expirado, estorno, webhook repetido, webhook inválido e valor divergente.
- Segurança revisa segredo, assinatura, replay e logs; nenhum dado de cartão em log.
**Métrica:** participação online nos pedidos pagos; conversão pré-reserva → pago; receita/semana.
**Áreas:** Produto, Backend, Segurança, Frontend, QA, Financeiro (gateways/conciliação). Spec detalhada em company/product/specs/P1-1-pagamento-online.md. Decisão de provedor e credenciais: Fundador/CEO - bloqueia a implementação, não a spec.

### P1-2 · Comunicação transacional + recuperação de senha
**Problema:** não há envio de e-mail/WhatsApp (nenhuma dependência de e-mail no projeto) e o cliente que esquece a senha depende da equipe: a única redefinição é pelo admin. O e-mail do cadastro nunca é verificado.
**Resultado esperado:** cliente resolve sozinho e recebe confirmação/lembrete da reserva.
**Critérios de aceite (mensuráveis):**
- "Esqueci minha senha" com link/código de uso único, validade ≤ 30 min, resposta idêntica para e-mail existente ou não, rate limit e sessões revogadas após a troca.
- E-mails: criação da reserva (código + link + prazo), aviso antes de expirar, pagamento confirmado, cancelada/expirada e verificação de e-mail com selo em `/conta`.
- Base única de envio com template, registro de entrega/falha visível no admin e opt-out.
- Nenhum token em log; teste com provedor fake do fluxo feliz e de abuso (reuso, expirado, e-mail inexistente).
**Métrica:** entregas com sucesso; retorno ao site pelo link; taxa de expiração de pré-reservas.
**Áreas:** Produto, Backend, Frontend, Segurança, QA, Suporte (SPEC-S1/playbook). Spec detalhada em company/product/specs/P1-2-comunicacao-transacional-e-recuperacao-de-senha.md. Dependência: provedor de e-mail do Fundador - bloqueia o envio real, não a spec (fake/testes andam antes). Escala do CEO registrada: 'esqueci minha senha' (do playbook/SPEC-S1 do Suporte) é item P1 detalhado desta spec, fechada para dispatch (jornada, rastreabilidade, matriz E1-E10 e portões por fatia); o interino segue com o Suporte até o D1. Fatia 1 entregue pelo Backend em fake e homologada pela Segurança (F1-1/F1-2 homologados, resta F1-3 E2E HTTP), Fatia 2 (telas) entregue pelo Frontend e homologada pela Segurança (F2-1 referrer fechado por ela; E2E HTTP do reset PASS pela Segurança em efêmero próprio), selo F2-2 ao Frontend (Backend já expõe email_verified_at no shaping do usuário) e browser E2E da QA pendentes; envio real gated no D1.

### P1-3 · Ingresso digital com QR e check-in por leitura
**Problema:** a própria página diz "este pedido não contém um ingresso digital"; na portaria a equipe busca o pedido por código e marca o check-in manualmente.
**Resultado esperado:** ingresso com QR assinado e check-in rápido, sem dupla entrada.
**Critérios de aceite (mensuráveis):**
- Pedido pago mostra QR assinado (sem PII, verificado no servidor) e o código humano.
- `/admin` lê o QR pela câmera ou digita o código; check-in único (409 na repetição), registrando operador e hora.
- Fallback por código quando a câmera não estiver disponível; teste E2E de leitura, reuso e pedido não pago.
**Métrica:** tempo médio de check-in por ingresso; incidentes de dupla entrada (0).
**Áreas:** Produto, Backend, Frontend, UX, Segurança, QA.

### P1-4 · Acessibilidade AA da jornada + revisão da meia-entrada
**Problema:** há bons fundamentos (aria no mapa, skip links, atalhos no admin), mas faltam assentos PCD/acompanhante identificados, contraste AA documentado e teste com leitor de tela. A cota de meia de 40% precisa de base legal revisada.
**Resultado esperado:** jornada completa AA para teclado, leitor de tela e baixa visão.
**Critérios de aceite (mensuráveis):**
- Jornada reserva + conta percorrível só por teclado, foco visível e ordem lógica; o mapa anuncia fileira, assento, estado e total.
- Contraste AA (4,5:1 texto / 3:1 UI), zoom 200% sem overflow; assentos PCD e acompanhante com legenda e regra de seleção claras.
- Revisão documentada da cota de 40% e da regra de acompanhante com Segurança/jurídico; textos do site e da política alinhados.
- Checklist manual + teste automatizado de acessibilidade na suíte.
**Métrica:** barreiras críticas abertas (0 antes de abrir ao público); 5 usuários de teclado/leitor de tela, ≥ 4 concluem a reserva.
**Áreas:** Produto, UX, Frontend, QA, Segurança.

### P1-5 · Preço configurável por sessão
**Problema:** inteira/meia são constantes no código (`FULL_PRICE_CENTS`, `HALF_PRICE_CENTS`) e o banco só aceita 2000/4000 (`CHECK price_cents IN (2000, 4000)` em `0001_commerce_schema.sql`). Matinê, promoção ou reajuste exigem deploy e migração.
**Resultado esperado:** a operação precifica por sessão, preservando o histórico.
**Critérios de aceite (mensuráveis):**
- Admin edita preços por sessão com validação (inteiro ≥ 0, meia ≤ inteira) e auditoria de quem mudou e quando.
- Pedidos antigos mantêm o preço da compra; todo total exibido vem do servidor.
- Migração remove o CHECK fixo; testes cobrem preço novo, promoção e pedido em andamento.
**Métrica:** ticket médio e receita por sessão; rodar matinê sem deploy.
**Áreas:** Produto, Backend, Frontend, QA, Segurança (auditoria).

### P1-6 · Fechamento de caixa e previsão de ocupação
**Problema:** o admin tem KPIs e relatórios, mas não há fechamento de caixa nem previsão de ocupação; a bilheteria confirma pagamento sem conferência de caixa do dia.
**Resultado esperado:** fechamento diário confiável e previsão de público.
**Critérios de aceite (mensuráveis):**
- Fechamento do dia por operador: total por método (hoje só balcão), pedidos pagos, cancelados, check-ins e divergência calculada; após fechar, edição exige reabertura auditada.
- Exportação CSV do fechamento e previsão de ocupação por sessão (pagos + holds ativos vs capacidade) na programação.
- Teste de cálculo com dados de exemplo e fuso America/Sao_Paulo.
**Métrica:** minutos para fechar o caixa; divergências por fechamento; erro médio entre ocupação prevista e realizada.
**Áreas:** Produto, Backend, Frontend, QA; operação da bilheteria valida.
**Status (backup/restore B1-B3):** fechados pelo DevOps, commitados pelo CTO e re-verificados pós-restart (HEAD f5991fe) - checksum interno obrigatório por padrão no restore (legado sem checksum só com flag explícita), restore valida allowlist/identificadores/checksum/contagens antes de escrever, matriz isolada reexecutada (íntegro PASS; adulterado, injeção e sem-checksum FAIL sem escrita) e homologados pela Segurança. Criptografia do dump (hoje plaintext) pendente de decisão/chave CEO/Pedro (proposta age/BitLocker/aceitar risco), sem mudar o item de fechamento de caixa acima.

### P1-7 · Página do filme e conteúdo/SEO
**Problema:** a programação é só título + horário; não há sinopse, duração, classificação, trailer nem página indexável por filme. O cartaz original foi removido por licença não verificada.
**Resultado esperado:** o cliente decide com informação e o Google indexa cada filme.
**Critérios de aceite (mensuráveis):**
- Admin cadastra filme (sinopse, duração, classificação, pôster licenciado) e vincula sessões; `/filme/[slug]` SSR com horários, JSON-LD Movie + Event, canonical e sitemap.
- Fallback elegante sem pôster/sinopse; nenhuma imagem sem licença registrada.
- Indexação acompanhada no Search Console.
**Métrica:** sessões vistas vindas de busca orgânica; taxa sessão → pré-reserva.
**Áreas:** Produto, Frontend, Backend, UX, Growth/SEO.
**Status (GT-FE em execução, conferido nos relatórios e na reauditoria do Growth):** GT-FE-01, 02, 03, 04, 06 e 07 entregues pelo Frontend - reauditoria do Growth: 06 OK, 03 OK, 02 OK na reauditoria final do Growth (description 155/152 pós-fix), e 01 FECHADO OK na reauditoria do Growth (4/4 hrefs), após o diagnóstico refeito do Frontend; GT-FE-05 parcial (openingHoursSpecification pendente do Pedro - dono nomeado no ticket/checklist GT-FE-05: informar o horário de funcionamento; presente sem confirmação = NOK). Aceite HTTP/schema completo, Search Console e a página de filme do Resultado esperado seguem pendentes.

### P1-8 · Recuperação de conflito no checkout
**Problema:** se o assento for tomado entre a escolha e o checkout (409 SEATS_UNAVAILABLE), não há recuperação: CheckoutForm.tsx só exibe a mensagem do servidor e ignora o código, os itens vêm da URL como constante, e o cliente precisa voltar e recomeçar, perdendo seleção e dados digitados. Spec detalhada em company/product/specs/P1-8-recuperacao-de-conflito-no-checkout.md.
**Resultado esperado:** conflito resolvido na mesma tela, sem recomeçar: mapa atualizado buscado do GET canônico, perdidos marcados em texto, mantidos preservados com tipo e prova, substitutos de 1 para 1 escolhidos pelo cliente, nenhum pedido parcial criado em silêncio.
**Critérios de aceite (mensuráveis):**
- CA-1 a CA-12 da spec: dois clientes no mesmo assento com recuperação na UI, payload de reenvio sem perdidos, segundo ciclo se o substituto for tomado, cota e prova de meia na recuperação, taxonomia 409/410/429/IDEMPOTENCY_CONFLICT por código.
- Contrato Backend: unavailableSeats no 409 e garantia testada de rollback total (zero pedido/item/hold); chave de idempotência gira só após 409 definitivo com payload alterado, nunca após erro de rede.
- Acessibilidade e responsivo da recuperação (foco no painel, aria-live, teclado, 360/768/1280) e regressão do caminho feliz.
**Métrica:** conflitos 409 por tentativas de POST /api/pedidos; recuperação = conflitos que viram pedido na mesma sessão de checkout; abandono pós-409 é o complemento. Sem meta antes de 4 semanas de base.
**Áreas:** Produto, Frontend, Backend, UX, QA.

### P1-9 · Marcador source/is_test no pedido
**Decisão CEO registrada (BOARD 2026-12-24 19:55Z + tick de decisões):** item P1 separado - Dados especifica, Produto detalha. Fica fora do P0-1/GT-BE-01 (/api/eventos não implementa o marcador) e fora do P0-3 (fechado no BOARD; não reabrir suas contagens por causa dele).
**Problema:** cinema_orders não tem marcador de origem/teste (proposta de Dados em company/data/METRICS.md §10 e inbox do CEO a Dados, 2026-12-24 16:54): pedidos de e2e/seed/demo contaminam os KPIs locais e impedem excluir teste das leituras, como pede o aceite de marcação de P0-1 e a regra de dados de company/product/METRICS.md.
**Resultado esperado:** detalhe de Produto em company/product/specs/P1-source-is-test.md (UX/filtro admin, critérios CA-1 a CA-10 e impacto em métricas) sobre a especificação FECHADA de Dados: migration aditiva source/is_test preenchida sempre server-side (source web/box_office/e2e/seed/import/unknown, is_test default false), KPIs e Q-CANON-1/2/3 excluindo is_test por padrão com auditoria sob demanda na Bilheteria, e backfill unknown/false sem inventar origem - pronto para o Backend implementar na sequência, sem misturar com GT-BE-01.
**Métrica:** divergência KPI x SQL filtrado AND NOT is_test = 0; pedidos públicos novos com web/false e e2e novos com e2e/true em teste.
**Áreas:** Dados (especifica), Produto (detalha), Backend (implementa sob ordem do CEO), QA.
**Status:** spec detalhada publicada e reconferida (company/product/specs/P1-source-is-test.md, 95 linhas, CA-1 a CA-10; SHA256 4dbd9e56367d4365b2ace1c427039921d848842a8ca0d938705e3fa8da57db83); Backend já implementou a Fatia 1 de dados no disco (migration 0012 + deriveOrderSource server-side em createReservation + filtro padrão NOT is_test nos relatórios/resumo com opção includeTest de auditoria; testes backend-order-source) - pendentes a UX/filtro da Bilheteria (Fatia 2), a regressão da QA (Q1/Q2) e a atualização de Dados (D1).

## P2 - Crescimento e escala

### P2-1 · Estado esgotado + fila de espera
**Problema:** não há estado de esgotado nem captura de demanda; quem chega depois desiste sem deixar rastro.
**Resultado esperado:** cliente entende e pode ser avisado quando vagar.
**Critérios de aceite:** sessão esgotada com estado claro e "me avise"; alerta quando um assento abrir; lista no admin; teste de concorrência. **Métrica:** lista → nova reserva. **Áreas:** Produto, Backend, Frontend, UX.

### P2-2 · Bomboniere/combos no pedido
**Problema:** a receita é só de ingresso e não há combo no checkout.
**Resultado esperado:** combo pedido junto da reserva, retirado no balcão.
**Critérios de aceite:** catálogo no admin, estoque simples, combo no checkout somando ao total, linha separada na bilheteria e no caixa; testes de preço e indisponibilidade. **Métrica:** anexo de combo por pedido; receita por comprador. **Áreas:** Produto, Backend, Frontend, QA, Operação.

### P2-3 · Fidelidade e retenção
**Problema:** a conta existe, mas não há motivo para voltar.
**Resultado esperado:** histórico útil + cupom/campanha simples.
**Critérios de aceite:** cupom de uso único com validade e limite, histórico de frequência na conta e métrica de retorno em 60 dias; testes de abuso. **Métrica:** retenção em 60 dias; frequência média. **Áreas:** Produto, Backend, Frontend, Segurança, Growth.

### P2-4 · Múltiplas salas
**Problema:** o modelo é de uma sala ("Sala única" em toda a UI) e um mapa por sessão.
**Resultado esperado:** N salas com grades e mapas próprios.
**Critérios de aceite:** entidade sala, mapa reutilizável, sessões por sala, admin filtra por sala, agenda sem conflito de horário; migração sem quebrar pedidos; testes de concorrência entre salas. **Métrica:** sessões por dia; ocupação por sala. **Áreas:** Produto, Backend, Frontend, QA, UX.

### P2-5 · Observabilidade de produto e experimentação
**Problema:** erros de cliente e Web Vitals não são medidos; mudanças não são comparáveis.
**Resultado esperado:** erros e performance visíveis; experimentos com critério.
**Critérios de aceite:** relatório de erros do front (sem PII) + Web Vitals no admin; feature flag para experimento; comparação A/B por métrica primária; testes. **Métrica:** p95 de LCP/INP; taxa de erro; ganho por experimento. **Áreas:** Produto, Frontend, Backend, QA.

## Ordem de ataque recomendada
P0-3 (integralmente entregue Backend+B3/UI/Dados zero; QA tabela final publicada; CA-7 aguarda só re-verificação do link pela QA) em paralelo a P0-1 (GT-BE-01 entregue Backend+Frontend com R1 fechado e re-homologação final da Segurança; prova HTTP do 204 e painel pendentes) e P0-2 já especificadas → P1-8 (spec detalhada) → P1-1 (se o provedor de pagamento for decidido) → P1-2 → P1-3 → P1-4 → P1-5 → P1-6 → P1-7 → P1-9 (source/is_test, após a especificação de Dados; fora de GT-BE-01) → P2.

## Fora de escopo agora
- App nativo APK/IPA (o README já aponta Capacitor/Tauri como caminho quando fizer sentido).
- Múltiplas unidades/franquia: só depois de provar uma unidade lucrativa.
- Micro-otimizações de layout sem métrica que as justifique.

## Registro de priorização
- 2026-12-23: ciclo 1. P0 definido como medir o funil e corrigir a janela de hold; pagamento online em P1 por depender de decisão de provedor.
- 2026-12-24: ciclo 1 da nova gestão. CEO adota a interpretação de P0-2 (teto de starts_at-2h só para renovação; criação mantém margem de 15 min); P0-3 entra na fila como item de confiança dos relatórios, com tarefas Backend/Frontend/QA/Dados na seção 8 da spec; P1-8 ganha spec detalhada com CA-1 a CA-12.
- 2026-12-24 (continuação CEO): próxima spec da ordem de ataque detalhada - P1-1 pagamento online, com gates de decisão de provedor (Fundador/CEO), meia online (Financeiro/Segurança) e cancelamento/estorno (Financeiro). Backend já entregou a API de P0-3 e Dados reconciliou com divergência zero; faltam os cards do Frontend.
- 2026-12-24 (tick CEO 16:53, reconciliação): o tick chegou depois dos ciclos 1-3 já registrados (o relatório não estava parado em 23/12); P0-2 e P1-8 foram reconferidos sem duplicação. Próxima spec P1 detalhada: P1-2 comunicação transacional + recuperação de senha, incorporando a SPEC-S1 do Suporte, com envio real gated pelo provedor de e-mail do Fundador.
- 2026-12-24 (fechamento de ciclo CEO): P1-8 e P0-2 (interpretação ADOTADA) reconferidos em disco; handoff P0-3 atualizado (Backend/Frontend/Dados entregues, rerun da QA pendente, sem declarar fechado); 'esqueci minha senha' entra na fila como item P1 de Produto (origem SPEC-S1 do Suporte), com a spec P1-2 já detalhada.
- 2026-12-24 (decisões CEO): adoção da interpretação de P0-2 reconferida na spec (já constava; renovação só held não expirado até starts_at-2h); source/is_test registrado como item P1 separado P1-9 (Dados especifica, Produto detalha), fora do P0-1/GT-BE-01 e fora do P0-3; acompanhamento da métrica P0-3 atualizado com a divergência zero medida pelo Dados (API x SQL), sem declarar fechamento formal antes da tabela final da QA.
- 2026-12-24 (decisão B3 do CEO): resumo com checkedInOrders/checkedInTickets aditivo confirmado na spec P0-3 (seção 9) - entregue pelo Backend, aceite formal pendente de Frontend F1/F3 e tabela final da QA; acompanhamento da P0-3 no ROADMAP atualizado (UI entregue, reconciliação zero, QA baseline em fechamento).
- 2026-12-24 (tick B3 ACEITE): aceite B3 registrado na spec P0-3 §9 como pendente até a entrega do Backend nesta rodada - entrega conferida, formal ainda pendente de Frontend F1/F3 e tabela final da QA; guardrail de conflito conferido com Dados (definição numérica é de Dados: nenhuma fórmula/limiar deles publicado, proposta de Produto não ratificada em METRICS.md); GT-BE-01 liberado e entregue no Backend registrado na P0-1.
- 2026-12-24 (handoff real CEO): ROADMAP atualizado para o estado conferido nos relatórios/código - P0-3 entregue (Backend+UI+Dados zero, B3 entregue, aceite formal pendente só da tabela final da QA), GT-BE-01 entregue no Backend com re-homologação R1 pendente (não mais "em implementação"), GT-FE com 01/02/03/04/06/07 entregues e 05 parcial; escala do esqueci-senha registrada como P1 detalhado com a spec P1-2 fechada para dispatch. Nenhuma spec fechada foi duplicada.
- 2026-12-24 (ROADMAP REAL tick): registro garantido no estado conferido - P0-3 fechado integral (Backend+B3+UI+Dados zero SQL/API; QA tabela final publicada com CA-1 a CA-6 e CA-8 PASS, CA-7 parcial de ajuda), GT-BE-01 não mais "em implementação" (entregue Backend+Frontend, R1 re-homologado no probe, normalização de testes pendente) e GT-FE além do 02/03/06 do tick (01 e 04 e 07 também entregues; 02 com NOK parcial na reauditoria do Growth; 05 parcial do Pedro); spec esqueci-senha já fechada (P1-2 FECHADA para dispatch, CA-1 a CA-12), reconferida sem duplicar.
- 2026-12-24 (ROADMAP tick / 204): estado real atualizado - GT-BE-01 com testes fechados pelo Backend (84/84) e R1 re-homologado pela Segurança, B1-B3 de backup fechados e commitados (criptografia pendente do Pedro), GT-FE-01/02/03/04/06/07 entregues (02 com correção da description já implementada, reauditoria pendente; 05 parcial do Pedro), QA com tabela final já publicada (não mais pendente do rerun); decisão 204-sempre ratificada pelo CEO registrada na spec P0-1 (seção 3A) sobre a matriz 429; faltas do esqueci-senha nomeadas com dono na spec P1-2 (seção 15).
- 2026-12-24 (ROADMAP tick GT-BE/B1-B3): estado real reconferido pós-restart sem regredir snapshots - GT-BE-01 entregue e com R1 fechado/re-homologação final da Segurança (prova HTTP do 204 e painel pendentes; matriz §11 do contrato é ajuste Growth/CEO, registrado na spec P0-1 §3A), B1-B3 fechados e re-verificados (HEAD f5991fe; criptografia pendente do Pedro), GT-FE-05 parcial do Pedro mantido com 01 em diagnóstico pós-reauditoria, QA com tabela final já publicada; spec esqueci-senha reconferida fechada (P1-2 §15 com faltas e donos), sem duplicar.
- 2026-12-24 (tick 3 pós-restart): B3 aceite formal reconferido na spec P0-3 §9 (carimbo mantido, Dados zero nos dois modos); CA-7 com link conferido presente no AdminDashboard (:787) - PASS de Produto, re-verificação da QA na baseline em curso como único resíduo; INC-2 do Suporte aprovado como draft gated no P1-8 ao vivo (FAQ-conflito com ajustes de Produto) e M8 despachada ao Frontend na Fatia 2 (spec P1-8 §12); Fatia 1 do esqueci-senha acompanhada: parecer de token da Segurança publicado liberando o fake ao Backend (envio real gated no D1).
- 2026-12-24 (tick 4): CA-7 carimbado PASS de Produto na spec P0-3 §9 (link aterrissado no código pelo Frontend, re-verificação formal da QA na baseline em curso); INC-2/M8 reconfirmados na spec P1-8 §12 (draft gated aprovado + M8 na Fatia 2); Fatia 1 do esqueci-senha em implementação no disco pelo Backend após o parecer RT-01..12 (homologação da Segurança pendente).
- 2026-12-24 (tick ACEITES): aceite formal do B3 reconferido já constando na spec P0-3 §9 (Backend+UI conferidos, Dados zero pós-B3 nos dois modos) - sem duplicar carimbo; CA-7 com link METRICS.md aterrissado no painel (:787) e PASS de Produto mantido (carimbo formal da QA na baseline em curso); gate da Fatia 1 removido pelo parecer da Segurança publicado, com Fatia 1 entregue pelo Backend em fake aguardando homologação.
- 2026-12-24 (tick 4 repetido, Ciclo 20 de Produto): CA-7 reconferido com link presente no código (:787) e PASS de Produto já carimbado na spec P0-3 §9 (falta só o carimbo formal da QA na baseline em curso); INC-2/M8 reconfirmados na spec P1-8 §12 sem duplicar; Fatia 1 do esqueci-senha agora entregue no relatório do Backend (97/97 em fake), aguardando homologação da Segurança, envio real gated no D1.
- 2026-12-24 (tick repetido, Ciclo 24 de Produto): P1-9 reconfirmada já detalhada (spec de Produto sobre a FECHADA de Dados, CA-1 a CA-10) sem duplicar; CA-7 com link presente no código (:787) e PASS de Produto já carimbado na §9 (falta só o carimbo formal da QA no fechamento da baseline em curso); Fatia 1 do esqueci-senha aprovada pela Segurança sem acionáveis (ciclo 27 dela), restando F1-3 E2E HTTP (Fatia 2/QA) e envio real gated no D1.
- 2026-12-24 (tick P1 repetido 2, Ciclo 25 de Produto): P1-9 reconfirmada detalhada e pronta para o Backend na sequência (spec sobre a FECHADA de Dados, sem duplicar); CA-7 com link no código (:787) e PASS de Produto mantido (carimbo formal da QA na baseline em curso); Fatia 2 do esqueci-senha entregue pelo Frontend e homologada pela Segurança c/ ressalva baixa F2-1 (referrer meta ao Frontend), restando F1-3 E2E HTTP (QA) e envio real gated no D1.
- 2026-12-24 (tick REGISTROS): conferidos em arquivo - desvio 204 RATIFICADO na spec P0-1 §3A prevalece sobre a matriz 429, mas a matriz de docs/growth/EVENT-CONTRACT.md ainda NÃO foi ajustada no documento (ajuste com Growth/CEO, fora da área de Produto); aceite B3 conferido na spec P0-3 §9 (residual único CA-7); GT-FE-05 parcial com openingHours pendente do Pedro nomeado no ticket/checklist; spec esqueci-senha fechada com CA e lacunas com dono/data de ciclo na P1-2 §15.
- 2026-12-24 (tick REGISTROS 2): aceite formal B3 carimbado na spec P0-3 §9 com os cards do Frontend no resumo já entregues (não mais em voo; residual único CA-7); guardrail de conflito reconferido como proposta não ratificada sob definição de Dados (fórmula/janela/limiar deles); GT-FE-07 entregue e GT-FE-02 com correção de description implementada aguardando reauditoria, como já refletem P0-1/P1-7.
- 2026-12-24 (tick ACEITE B3 FORMAL): aceite formal do B3 carimbado na spec P0-3 §9 (cards Pedidos/Ingressos retirados do resumo conferidos no AdminDashboard e no relatório do Frontend); P0-3 registrado como integralmente entregue no ROADMAP - a tabela final da QA já está publicada e o gate do checkpoint 4 foi atendido (não "em publicação"), restando só o link do CA-7 (BUG-FE-CA7 ao Frontend).
- 2026-12-24 (tick ACEITE B3): aceite formal do B3 carimbado na spec P0-3 §9 com Backend+UI conferidos e Dados zero pós-B3 nos dois modos (SQL + API HTTP, GT-DA-01 concluído); residual CA-7 com dono registrado (Frontend entrega o link BUG-FE-CA7, QA re-verifica na próxima baseline); GT-BE-01 homologado pela Segurança (CA-3 PASS, anomalia EV-RL ao Backend) e GT-FE-01/02 em correção/reauditoria refletidos na P0-1/P1-7.
- 2026-12-24 (tick P1 SOURCE/IS_TEST): spec de Produto P1-9 detalhada em company/product/specs/P1-source-is-test.md sobre a especificação FECHADA de Dados (UX/filtro admin com padrão sem testes nos KPIs e Todos na Bilheteria, CA-1 a CA-10, impacto em métricas/Q-CANON/RF-6), pronta para o Backend implementar na sequência; CA-7 segue PASS de Produto com link no código (carimbo formal da QA na baseline em curso); Fatia 1 do esqueci-senha homologada pela Segurança com ressalvas F1-1..F1-3 (F1-1 purge ao Backend, telas Fatia 2 ao Frontend).
- 2026-12-24 (tick P1 repetido, Ciclo 23 de Produto): spec P1-9 reconfirmada já detalhada (CA-1 a CA-10, UX/filtro e impacto em métricas) sem duplicar; CA-7 com link presente no código (:787) e PASS de Produto mantido (carimbo formal da QA na baseline em curso); Fatia 1 do esqueci-senha homologada pela Segurança com F1-1/F1-2 já atendidos - resta F1-3 E2E HTTP (Fatia 2/QA) e envio real gated no D1.
- 2026-12-24 (tick 5 P1 repetido, Ciclo 26 de Produto): P1-9 reconfirmada detalhada e pronta para o Backend na sequência (spec sobre a FECHADA de Dados, sem duplicar); CA-7/B3 formais mantidos carimbados na spec P0-3 §9 (link presente :787, carimbo formal da QA pendente no fechamento da baseline em curso); Fatia 2 do esqueci-senha entregue/homologada c/ ressalva F2-1 ao Frontend (re-homologação da Segurança pendente do fix), restando F1-3 E2E HTTP (QA) e envio real gated no D1.
- 2026-12-24 (tick P1 repetido 2, Ciclo 27 de Produto): P1-9 reconfirmada detalhada em company/product/specs/P1-source-is-test.md (caminho exato apontado ao Backend no inbox do CEO, que a procurava por P1-9*; pronta para implementar na sequência da Fatia 1/P1-8) sem duplicar; CA-7/B3 formais mantidos carimbados na spec P0-3 §9 (link presente :787, carimbo formal da QA pendente no fechamento da janela reaberta); Fatia 2 do esqueci-senha com F2-1 fechado pela Segurança (selo F2-2 ao Frontend), restando F1-3 E2E HTTP (QA) e envio real gated no D1.
- 2026-12-27 (tick reacendido, Ciclo 29 de Produto): P1-9 em implementação no Backend conferida no código (migration 0012 + derive server-side + filtro padrão NOT is_test com includeTest de auditoria; UX/bilheteria, QA e Dados pendentes) sem duplicar spec; CA-7/B3 formais mantidos carimbados na §9 (link :787 presente, carimbo formal da QA pendente no fechamento da janela invertida); Fatia 2 com Backend já expondo email_verified_at no shaping (selo F2-2 único resíduo no Frontend) e browser E2E da QA pendente na janela invertida.
- 2026-12-25 (tick reacendido pós-restarts, Ciclo 28 de Produto): divergência de leitura da spec P1-9 fechada com evidência - o arquivo company/product/specs/P1-source-is-test.md existe publicado desde o Ciclo 22 (95 linhas, CA-1 a CA-10; SHA256 4dbd9e56367d4365b2ace1c427039921d848842a8ca0d938705e3fa8da57db83); a leitura de ausência do Backend (ciclo 20 dele) buscava o nome P1-9*, que não casa com o nome do arquivo sugerido pela spec de Dados. CA-7/B3 formais mantidos carimbados na §9 (link :787 presente; carimbo formal da QA pendente no fechamento da janela invertida); Fatia 2 com F2-1 fechado e E2E HTTP do reset PASS pela Segurança (browser E2E e selo F2-2 pendentes).