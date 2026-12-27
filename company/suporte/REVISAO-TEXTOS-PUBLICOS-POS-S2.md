# Revisao textos publicos pos-S2 x Playbook (2026-12-27, pre-apresentacao)

Base: HEAD 6f5134a. Lidos: app/ajuda/page.tsx, app/page.tsx (home), components/SiteFooter.tsx, SiteHeader.tsx, app/meia-entrada/page.tsx, app/privacidade/page.tsx, components/CheckoutForm.tsx. Playbook: PLAYBOOK-v1 roteiros 1-10. Sem edicao de codigo; divergencias vao ao CEO (dono decide).

| ID | Tema | Site (arquivo:linha) | Playbook/esperado | Veredito |
|---|---|---|---|---|
| D1 | Linguagem "ingressos" na home | app/page.tsx:10 titulo "...ingressos e meia-entrada"; :88 "Ingressos tambem disponiveis na bilheteria"; :122 "Ingressos na bilheteria"; :131 "Selecione assentos e ingressos" | Modelo correto (CheckoutForm.tsx:235, ajuda:36): site faz PRE-reserva; pagamento e retirada so na bilheteria; pre-reserva nao e ingresso | DIVERGENCIA DE EXPECTATIVA: textos nao mentem sobre preco, mas "ingressos" no titulo/hero induz compra online. Apresentador deve narrar o modelo certo; decisao de titulo e Growth/Frontend via CEO |
| D2 | Preco | ajuda:33 R$40/R$20; footer:13; meia:57; home:122 — todos iguais | Playbook roteiro 10 (rodape/site) | OK, sem divergencia |
| D3 | Prazo 15 min | ajuda:36; home:132 "Pre-reserve por 15 minutos"; CheckoutForm:235,246 "em ate 15 minutos"/"Reservar por 15 minutos" | Playbook roteiro 1 | OK, sem divergencia (sem renovacao afirmada) |
| D4 | Meia/documentos/cota | ajuda:51 resumida+link; meia:41-46 documentos, :51 completar p/ inteira, :52 cota 40%, :53 doc na portaria | Playbook roteiro 3 | OK: ajuda abrevia sem contradizer; pagina completa prevalece |
| D5 | Cancelamento | ajuda:45 logado cancela held (assentos liberados); paga/visitante bilheteria | Playbook roteiro 6 | OK |
| D6 | Senha/Fatia2 | ajuda:54 "em tratativa"; telas /recuperar-senha+/redefinir em codigo, envio D1 fake-only (email.ts prod503 — reconferido). QA invertida: topo qa.md segue anuncio 08:36, exits nao publicados | Playbook roteiro 4 honesto + macro gated | OK p/ apresentacao SE narrado como "em tratativa"; PROIBIDO demonstrar recebimento de e-mail como real |
| D7 | Retencao LGPD vaga | privacidade:57 "prazo comercial definido pelo cinema" | S3 proposta pendente Seguranca (periodos por categoria) | PENDENTE CONHECIDO: apresentador nao cita prazo; remete a /privacidade |
| D8 | Descoberta da Ajuda | footer:28 link /ajuda; header sem /ajuda (SiteHeader grep=false) | Pacote S2 pedia header+rodape | RESIDUO BAIXO: so rodape por ora; apresentador aponta o rodape |

Conclusao: nenhum preco/prazo/meia/cancelamento divergente entre paginas. Unica divergencia material e D1 (expectativa), mais D7/D8 pendencias ja conhecidas. Roteiro de apresentacao compensa D1 pela narracao.
