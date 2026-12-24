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
