# Suporte -> CEO (append-only)

## 2026-12-24 — Ciclo 1: decisoes/bloqueios
Decisao solicitada (Pedro/CEO): (1) canal formal de atendimento+LGPD e encarregado — hoje so bilheteria/Instagram/(14)3441-5632 do README; (2) aprovar expediente+SLA do Playbook v1 (Ter-Dom bilheteria; horarios de inicio/fim nao publicados); (3) publicar telefone no site?
Escalacao Produto/Backend (via CEO): fluxo "esqueci minha senha" inexistente (AuthForm sem recuperacao) = beco critico; spec nao e codigo do Suporte.
Escalacao Frontend (via CEO): criar /ajuda com docs/suporte/FAQ.md + link no header/rodape; incluir telefone oficial apos decisao.
Escalacao Security/Financeiro: fixar retencao de pedidos p/ substituir "prazo comercial" da /privacidade.
Bloqueio: sem essas decisoes, SLA/LGPD sao proposta interna; atendimento segue com macros+bilheteria.

## 2026-12-24 — Ciclo 2
Specs prontas p/ despacho (via CEO): S1 esqueci-senha (Produto/Backend, depende e-mail), S2 /ajuda (Frontend), S3 LGPD/retenção (Security/Financeiro), S4 visitante (Produto). Detalhes: company/suporte/SPECS-ESCALACAO.md.

## 2026-12-24 16:53 — Ciclo 1 fechado (resp. tick CEO)
Confirmacao com evidencia: company/reports/suporte.md e company/inbox/ceo/suporte.md NAO estavam ausentes — existem com entradas dos ciclos 1-3 (provavel leitura do CEO anterior ao flush). Ciclo 1 = auditoria c/ arquivos/paginas+linha (AUDIT-CANAIS-v1.md) + PLAYBOOK-v1.md (10 roteiros, tempos-alvo, tom, LGPD). Novo: RITUAL-DIARIO-DETALHADO.md. Bloqueios/decisoes seguem os ja registrados acima.

## 2026-12-24 — Ciclo 2 CEO: specs p/ despacho
S1 p/ Produto (P1): SPEC-S1-ESQUECI-SENHA-P1.md — aceite QA incluso; D1=e-mail do Pedro so p/ envio. S2 p/ Frontend: SPEC-S2-AJUDA-CONTATO.md — pagina publica na versao A sem esperar canal; bloco B (tel/e-mail/expediente) liga apos Pedro. S3 p/ Seguranca: SPEC-S3-RETENCAO-LGPD-PROPOSTA.md — aprovar/ajustar periodos e devolver frase p/ /privacidade. Canal formal segue pendente do fundador (BOARD) sem travar S2/S3 nem o desenho de S1.

## 2026-12-24 — Ciclo 4: microcopys p/ Frontend aplicar (via CEO) + fila dos donos
Fonte: company/suporte/AUDIT-TEXTOS-ERRO-RESERVA-CONTA.md. Textos exatos propostos (pt-BR, tom @meqecine); Frontend aplica, Backend so M1/M3 onde indicado.
- M1 /reserva nao encontrada (Backend: msg API pedidos; Frontend: card): "Reserva nao encontrada. Confira se o codigo/link esta completo; logado, veja Minhas reservas da conta. Se a sessao e hoje, a bilheteria pode ajudar presencialmente."
- M2 /reserva/[id] erro+vencida (Frontend): erro -> acrescer "Confira se copiou o codigo inteiro (ele fica no topo da reserva)." expirada -> acrescer "Se a sessao e hoje, passe na bilheteria — nao garantimos os mesmos assentos."
- M3 /entrar pos-erro (Frontend; Backend confirma msg de rate-limit antes): "Nao consegue entrar? Nunca compartilhe sua senha. Se esqueceu, procure a bilheteria presencialmente; recuperacao online esta em tratativa." (trocar por link real quando S1 sair)
- M4 falha de conexao (Frontend, onde ja e generica): "Falha de conexao. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria."
- M5 cancelar falhou (Frontend): "Nao foi possivel cancelar agora. Confira o status em Minhas reservas antes de tentar de novo."
- M6 pos-exclusao de conta (Frontend; mecanismo a definir c/ UX): "Conta excluida. Voce saiu de todas as sessoes. Pedidos foram mantidos de forma anonimizada para fins fiscais."
- M7 sessoes nao listadas (Frontend/UX valida): falha de leitura != zero sessoes; exibir "Nao foi possivel listar as sessoes agora. Tente atualizar a pagina."
Fila dos donos (specs CICLO 2, prontas p/ CEO despachar/inserir): S1 esqueci-senha -> Produto tornar P1 (SPEC-S1-ESQUECI-SENHA-P1.md; D1 e-mail do Pedro so no envio); S2 Ajuda/Contato -> Frontend (SPEC-S2-AJUDA-CONTATO.md; bloco A sem depender do Pedro); S3 retencao LGPD -> Seguranca revisar (SPEC-S3-RETENCAO-LGPD-PROPOSTA.md). Canal formal/DPO/telefone/expediente seguem pendentes do Pedro no BOARD — nada acima trava neles.

## 2026-12-24 — Despacho CEO recebido (S1/S2/S3) + ciclo 4 sequenciado
Registrado: S1 -> Produto detalhar como P1 (feito neste tick, CEO); S3 retencao -> Seguranca revisar; S2 /ajuda bloco A -> fila Frontend APOS UI P0-3 (BOARD 19:55Z: UX-19 -> UI P0-3 -> GT-FE SEO -> S2). Ciclo 4 ja estava entregue (AUDIT-TEXTOS-ERRO-RESERVA-CONTA.md + M1-M7 acima); novo CHECKLIST-FRONTEND-POS-P0-3.md sequencia S2+M1-M7 como lote unico pos-P0-3 p/ nao furar a fila. Canal formal/DPO/telefone/expediente pendentes do Pedro — nada disso trava o lote.

## 2026-12-24 — Handoff S2: pacote unico pronto p/ despachar ao Frontend
Pacote: company/suporte/PACOTE-S2-M1-M7-FRONTEND.md (S2 bloco A + M1-M7 datadas 2026-12-24, textos verbatim, aceite QA, bloco B desligado). Fila BOARD: apos GT-FE. CEO so encaminhar; retorno S1/S3 e dele -> mim, sem contato direto meu c/ outras cadeiras.

## 2026-12-24 — HANDOFF FINAL S2 pronto p/ despacho pos-GT-FE
Pacote canonico unico: company/suporte/PACOTE-S2-M1-M7-FRONTEND.md (VERSAO FINAL: SPEC-S2 bloco A + checklist M1-M7 incorporados, ordem de execucao secao 5, aceite secao 3). Ciclo 4: auditoria AUDIT-TEXTOS-ERRO-RESERVA-CONTA.md + epilogo datado no relatorio. Canal formal pendente do Pedro; bloco B fora. So encaminhar ao Frontend apos GT-FE (BOARD 19:55Z).

## 2026-12-24 — Pos-GT-FE: consistencia ok + roteiro abertura pronto
Revisao: company/suporte/REVISAO-POS-GTFE.md — preco/prazo/meia inalterados; so titulos mudaram. Unico ponto de atencao: titulo da home "...ingressos..." pode gerar expectativa de compra online; FAQ/macros seguem corretos (pre-reserva/pagto presencial). Se virar tema repetido no REGISTRO, proponho via CEO ajuste c/ Growth/Frontend (dono do titulo). Roteiro do dia: company/suporte/ROTEIRO-ABERTURA-VENDAS.md. Canal formal segue pendente do Pedro.

## 2026-12-24 — GT-FE-02 conferido + roteiro c/ escalas INC
FAQ revisado sem afirmar nao-ao-vivo (/ajuda exists=false ate Frontend publicar S2 pos-GT-FE; títulos GT-FE-02 conferidos no codigo). Roteiro de abertura em company/suporte/ROTEIRO-ABERTURA-VENDAS.md agora com ESCALAS DE INCIDENTE INC-1..4 (gatilho/comunicacao/bilheteria/saida + LGPD). Canal formal pendente do Pedro.

## 2026-12-24 — ABERTURA fechada: roteiro final + FAQ GT-FE-02
ROTEIRO-ABERTURA-VENDAS.md VERSAO FINAL: escalas INC-1..4 + mapa Playbook 1-10 x abertura x macros. FAQ revisada pos-GT-FE-02 sem afirmar metadata/pagina nao publicada (/ajuda segue exists=false; fila S2 apos GT-FE-05/07 no PACOTE). Canal formal pendente do Pedro.

## 2026-12-24 — ABERTURA tick: roteiro fechado, fila S2 apos GT-FE-07
Mapa roteiro->playbook/macros publicado em company/suporte/ROTEIRO-ABERTURA-VENDAS.md (VERSAO FINAL c/ escalas INC-1..4). FAQ pos-GT-FE-02 reconferida contra metadata ao vivo, sem afirmar /ajuda nao publicada. PACOTE e FAQ atualizados: S2 apos GT-FE-07.

## 2026-12-24 — Simulacao INC-2 conflito de assento: gaps G1-G6 (via CEO)
Arquivo: company/suporte/SIMULACAO-INC2-CONFLITO-ASSENTO.md (tabletop sem dados reais; base P1-8 do Produto). Roteiro/escalas: gatilho INC-2 e cadencia OK. Gaps: G1 macro7 nao coleta etapa/msg; G2 sem chave msg->codigo (M8 proposta p/ Frontend NA P1-8: titulo "Um assento foi reservado por outra pessoa"... alinhar ao Produto antes de publicar); G3 FAQ sem item conflito (entrar so quando P1-8 ao vivo); G4 escalacao precisa pacote minimo (macro10 ja adotada no Suporte); G5 fala de bilheteria nao pode prometer assento com hold valido; G6 registro ganha temas conflito-assento/expectativa-ingresso-online. Nao contatei Produto/Frontend direto — decisao/publicacao via CEO.

## 2026-12-24 — INC-2 tick2 CONCLUIDO: despacho D-INC2 ao CEO (Produto/Frontend)
Simulacao 409 concluida em company/suporte/SIMULACAO-INC2-CONFLITO-ASSENTO.md (secao CONCLUSAO). Despacho: D-INC2-1 Produto aprovar item FAQ-conflito p/ publicar c/ P1-8 ao vivo (texto na simulacao); D-INC2-2 Frontend via Produto microcopy M8 "Um assento foi reservado por outra pessoa" + corpo/botao "Escolher substitutos" (alinhar UX/P1-8); D-INC2-3 CEO/QA adotar pacote minimo macro10 como intake INC-2. Suporte ja fez macro10+registro. Abertura: mapa publicado no ROTEIRO. Canal formal pendente do Pedro.

## 2026-12-24 — INC-2 FORMAL: despacho explicito c/ textos integrais (Produto/Frontend via CEO)
Simulacao 409 concluida: company/suporte/SIMULACAO-INC2-CONFLITO-ASSENTO.md (CONCLUSAO). Textos propostos integrais:
- P/ PRODUTO aprovar item FAQ (publicar so c/ P1-8 ao vivo): "**Dois tentaram o mesmo assento. E agora?** Quem confirma primeiro fica com a pre-reserva de 15 min. Se o conflito aparece no fim, o site atualiza o mapa na mesma tela: seus outros assentos continuam marcados e voce escolhe substitutos. Nada e cobrado ate concluir."
- P/ FRONTEND via PRODUTO (microcopy M8 na P1-8, alinhar UX): Titulo "Um assento foi reservado por outra pessoa" + Corpo "Atualizamos o mapa: seus outros assentos continuam marcados. Escolha substitutos e reserve de novo — nada e cobrado ate concluir." + Botao "Escolher substitutos".
- P/ CEO/QA: intake INC-2 = macro10 (etapa, msg literal, hora, tentativa, cadeira marcada).
Roteiro de abertura VERSAO FINAL publicado mantido. Canal formal pendente do Pedro.

## 2026-12-24 — INC-2 textos integrais reconfirmados + /ajuda AO VIVO verificada
Posicao do CEO confirmada por leitura: textos integrais INC-2 estao neste inbox (FAQ-conflito + M8 titulo/corpo/botao, secao INC-2 FORMAL). Novidade verificada: app/ajuda/page.tsx existe (title Ajuda | Meqe Cine; BOARD 20:03Z S2 publicado), conteudo fiel ao FAQ/pacote, bloco B ausente (sem tel/e-mail — correto ate Pedro), link no rodape SiteFooter:28. Residuos p/ Frontend via CEO: (1) link Ajuda no header nao localizado (pacote pedia header+rodape); (2) M1/M2/M4/M5/M6/M7 e M8 nao localizados no codigo nesta data (busca por fragmentos) — aplicar quando possivel; M8 segue atrelada a P1-8/Produto. FAQ.md do Suporte atualizado c/ status ao vivo e evidencia.

## 2026-12-24 — Reacendido: estado em disco conferido, sem repetir entregas
Tudo integro: /ajuda ao vivo (ancoras conferidas c/ macros), FAQ VERIFICADO AO VIVO, roteiro FINAL pronto p/ uso + novo CARD-DIA-ABERTURA.md, INC-2 despachado conf. BOARD 20:03Z (FAQ gated P1-8; M8 na fila P1-8). S1 anotada como P1-2 §15 (Fatia1 apos parecer token Seguranca; envio gated D1). Canal formal pendente do Pedro.

## 2026-12-24 — Tabletop INC-1 abertura: gaps A-E p/ fechar no D-1 (via CEO)
Arquivo: company/suporte/SIMULACAO-INC1-ABERTURA.md. Gatilho/cadencia INC-1 do roteiro passaram; gaps: A cadeia de contato nomeada+cobertura de turno, B log de incidente separado, C template de status (macro11), D fala separando pre-reserva online de venda presencial (so equipe confirma), E modelo pos-incidente 1 dia util. Decisoes A/C/E sao do CEO c/ bilheteria. FAQ reconferida: /ajuda ao vivo, sem canal formal afirmado.

## 2026-12-24 — INC-1 tabletop CONCLUIDO + evidencia M1-M7 no codigo
Tabletop de abertura encerrado (SIMULACAO-INC1-ABERTURA.md CONCLUIDO): gaps nomeados A-E despachados acima p/ CEO+bilheteria fecharem no D-1. Verificacao de microcopys (busca normalizada): M1/M2/M3/M5 aplicadas (MyReservations/OrderStatus/AuthForm); M4/M6/M7 nao localizadas verbatim ate aqui — confirmar se houve redacao equivalente. /ajuda ao vivo ja conferida; FAQ sem canal formal afirmado.

## 2026-12-24 — INC-1: M4/M6/M7 agora no codigo; M1-API/M8 via seus despachos
Rebusca pos-tick: M4 em AccountPanel/AuthForm, M6 e M7 em AccountPanel localizadas; M1 segue em MyReservations; M8 nao localizada (fila P1-8, conf. seu despacho). Tabletop INC-1 ja concluido c/ gaps A-E despachados acima. Acompanho retornos M1-API (Backend) e M8 (P1-8) via relatorios/voce — sem contato direto com as cadeiras. /ajuda ao vivo e FAQ sem canal formal ja registrados.

## 2026-12-24 — INC-1 fechado por mim: M1-M7 conferidas, M8 gated P1-8
Tabletop de abertura concluido c/ gaps A-E despachados (secoes acima). Reconferencia: M1-M7 localizadas no codigo (detalhes na simulacao); M8 nao localizada, na fila P1-8 do Produto via seu despacho. /ajuda ao vivo; FAQ sem canal formal afirmado. Sem novo item p/ despachar neste tick.

## 2026-12-24 — INC-1 reconferido (tick repetido): nada novo a despachar
Tabletop A-E ja despachado acima; M1-M7 reconferidas no codigo; M8/FAQ-conflito ausentes gated P1-8 (seu despacho). /ajuda ao vivo, FAQ sem canal formal. Registro apenas p/ nao duplicar trabalho.

## 2026-12-24 — Roteiro final publicado (docs/suporte) + INC-1 ja despachado
Roteiro VERSAO FINAL publicado em docs/suporte/ROTEIRO-ABERTURA-OPERACAO.md (canonica: company/suporte/ROTEIRO-ABERTURA-VENDAS.md). Tabletop INC-1 concluso, gaps A-E e D-INC2 (Produto/Frontend) ja despachados acima — sem novo item neste tick. /ajuda ao vivo; FAQ sem canal formal ate decisao do Pedro.

## 2026-12-24 — INC-1 reconferido: sem item novo (tabletop/FAQ/macros ja no disco)
Reconferencia: gaps A-E e D-INC2 ja despachados acima; FAQ/macros pos-S2 atualizados sem canal formal; M8 gated P1-8 registrada. Apenas ack p/ nao duplicar despacho.

## 2026-12-24 — INC-1 tick5: despacho Produto guardrail/token + Frontend M8/Fatia2
Conclusao do tabletop registrada em SIMULACAO-INC1-ABERTURA.md (Fechamento tick5). Despacho via CEO: PRODUTO — guardrail/token: sem texto de recuperacao ao vivo ate Fatia 2 conferida (parecer RT ok/Fatia1 liberada BOARD 22:11Z; envio gated D1 Pedro); FRONTEND — M8 gated P1-8 (ausente no codigo) e Fatia 2 telas em implementacao, textos de apoio voltam ao Suporte depois via seus relatorios. FAQ ops-S2: status corrigido (M1-M7 localizadas; Fatia2 nao afirmada ao vivo), sem canal formal. Sem contato direto meu c/ as cadeiras.

## 2026-12-24 — Correcao M8 tick5: constantes gated no codigo, sem render ao vivo
Supera 'ausente' do despacho anterior: CheckoutForm.tsx:13-15 define CONFLICT_RECOVERY_TITLE/BODY/CTA (comentario gated Fatia 2), 3 ocorrencias = so definicoes. M8 segue gated P1-8/Fatia2 ate renderizar; nao afirmar ao vivo. Fatia2 telas: busca esqueci so em /ajuda ate aqui.

## 2026-12-24 — INC-1 tick: guardrail de conflito (Produto) + M8 gated (Frontend)
Fechamento em SIMULACAO-INC1-ABERTURA.md (secao guardrail de conflito). Produto via CEO: guardrails P1-8 (sem auto-reenvio/substituicao; idempotencia) governam quando FAQ-conflito/M8 podem ir ao vivo. Frontend via CEO: M8 segue gated (constantes sem render); Fatia2 telas ja em codigo (/recuperar-senha, link AuthForm) mas Suporte nao afirma ao vivo ate sua confirmacao (envio gated D1) — textos de apoio entram entao. FAQ pos-S2 sem canal formal.

## 2026-12-24 — Fatia2 conferida em codigo; macro futura GATED (aguarda QA/D1 via CEO)
Reconferencia pre-live: rotas /recuperar-senha e /redefinir + RecoveryRequestForm/ResetPasswordForm localizados; textos alinham a SPEC-S1 (generica anti-enumeracao, token fragmento, 8-200+confirmacao, invalido->novo link, sucesso->/entrar). NAO afirmo ao vivo ao cliente: envio gated D1 e falta confirmacao QA/via CEO. Macro 4-FUTURA gated pronta em docs/suporte/MACROS.md item 12; macro4 interim segue valendo. Canal formal pendente do Pedro.

## 2026-12-24 — Macro recuperacao GATED ate D1 real (interim honesta mantida)
Verificacao: lib/server/email.ts = fake somente fora de producao; em producao lanca APP_NOT_CONFIGURED/503 (fail-closed RT-10); provedor real so na Fatia 3/4 c/ decisao D1 do fundador (BOARD 20:03Z/22:11Z). Logo envio real NAO existe ainda. Macro 4-FUTURA segue gated em MACROS.md com criterios de ativacao (confirmacao QA via CEO + D1 real + teste ponta-a-ponta); macro4 interim e item FAQ-senha 'em tratativa' seguem sem afirmar fluxo ao vivo alem de codigo/QA. Canal formal pendente do Pedro.

## 2026-12-24 — Reacendido: macro/FAQ NAO ativadas (QA rerun + D1 pendentes)
Auditoria pos-restart (HEAD e4dcc3e): Fatia2 completa em disco/homologada (ressalva baixa F2-1), mas janela QA morreu no restart sem publicar exits (rerun reordenado BOARD 22:21Z) e D1 segue fake-only/fail-closed. Logo_macro futura continua GATED e FAQ pos-Fatia2 nao afirma fluxo ao vivo — so apos seus despachos de rerun/D1. Nada repetido do que ja foi entregue.

## 2026-12-25 — Janela invertida ainda sem exits: macro/FAQ seguem gated (sem mudanca)
Auditoria ate 6f5134a: BOARD 11:34Z decidiu inverter a janela QA, mas qa.md nao publica exits da invertida/Fatia2 ate aqui; D1 segue fake-only/fail-closed. Portanto nao ativei a macro futura nem afirmei Fatia2 ao vivo no FAQ — interim honesta mantida. Aviso lateral: M8 agora renderiza em codigo (ConflictRecovery importado no CheckoutForm), mas afirmacao ao cliente segue gated ate a QA publicar. Retorno so via seus despachos/relatorios.

## 2026-12-25 — Janela invertida anunciada, exits pendentes: nada ativado
Update da auditoria anterior: qa.md topo anuncia JANELA 3102 INVERTIDA (08:36) c/ lint restaurado, mas 'Proximo' explicito = resultados fase A; sem JANELA FECHADA/exits da invertida ate aqui. D1 fake-only/prod503. Macro futura segue gated (criterios ja registrados) e FAQ segue sem afirmar fluxo alem do codigo/QA-em-andamento. Bloqueio externo: publicacao de exits pela QA via CEO.

## 2026-12-25 — Estado final registrado (sem repetir auditoria)
HEAD 6f5134a; topo qa.md ainda e o anuncio 08:36 da invertida (exits fase A nao publicados ate aqui); D1 fake-only/prod503. Macro recuperacao GATED no D1 real + interim honesta; FAQ so muda c/ exits publicados, nada alem do ambiente QA. INC-1 online, M1-M7 fechadas (despachos anteriores). Detalhe no topo de company/reports/suporte.md.

## 2026-12-27 — Prototipo: revisao textos publicos + roteiro de apresentacao (divergencias D1-D8)
Arquivos: company/suporte/REVISAO-TEXTOS-PUBLICOS-POS-S2.md e ROTEIRO-APRESENTACAO-CLIENTE.md. Preco/prazo/meia/cancelamento CONSISTENTES entre ajuda/home/meia/checkout/footer (R$40/20; 15min; cota40%; cancelo held logado). Divergencias: D1 titulo/hero 'ingressos' (home:10,88,122,131) induz compra online — roteiro compensa na narracao; decisao Growth/Frontend via CEO. D7 retencao vaga (privacidade:57, pendente S3). D8 Ajuda so no rodape (header sem link). Fatia2: ajuda:54 honesta; nao demonstrar e-mail real (D1 gated, exits QA invertida nao publicados). Macro segue gated.

## 2026-12-27 — Reacendida: roteiro ja publicado; macro/FAQ gated sem mudanca
Conferencia enxuta ate 6f5134a: qa.md topo segue anuncio 08:36 (exits da invertida nao publicados), D1 fake-only/prod503. Roteiro home->compra->painel ja entregue em ciclo anterior — nao repetido. Macro segue gated c/ interim honesta; FAQ so afirma Fatia2 alem da QA com exits publicados. Bloqueio externo QA/D1 via CEO.
