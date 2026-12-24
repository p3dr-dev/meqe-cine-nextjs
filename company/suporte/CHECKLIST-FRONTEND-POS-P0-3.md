# Checklist Frontend pos-P0-3 — S2 /ajuda bloco A + microcopys M1-M7 (Suporte -> CEO -> Frontend)

Ordem BOARD 19:55Z: UX-19 -> UI P0-3 F1-F6 -> GT-FE SEO -> S2 /ajuda bloco A. Nada aqui furar essa fila; executar S2+M1-M7 como lote unico apos P0-3, sem depender do canal formal (pendente do Pedro).
Textos-fonte: SPEC-S2-AJUDA-CONTATO.md, docs/suporte/FAQ.md, AUDIT-TEXTOS-ERRO-RESERVA-CONTA.md, inbox/ceo/suporte.md (M1-M7 verbatim).

## Lote (ordem sugerida de execucao)
[ ] 1. Pagina /ajuda bloco A (FAQ.md; SEM tel/e-mail/expediente — bloco B desligado) + links header/rodape e ancora de /entrar, /reserva, /privacidade.
[ ] 2. M1 /reserva nao encontrada (card Frontend; msg API = Backend) — proximo passo apos o erro.
[ ] 3. M2 /reserva/[id] erro (dica codigo completo) e expirada (sessao hoje -> bilheteria, sem promessa de assento).
[ ] 4. M5 cancelar falhou -> conferir status em Minhas reservas.
[ ] 5. M3 /entrar pos-erro (aviso honesto; link real so quando S1 do Produto entrar; Backend confirma msg rate-limit antes de citar prazo).
[ ] 6. M4 falhas genericas de conexao -> conferir internet + alternativa bilheteria (onde o catch ja e generico).
[ ] 7. M6 confirmacao pos-exclusao de conta (mecanismo c/ UX) e M7 falha ao listar sessoes != zero sessoes (UX valida).

## Aceite p/ QA conferir
- /ajuda em 1 clique (home/reserva), mobile 360 sem overflow, bloco B ausente sem placeholder/buraco.
- Nenhum texto promete: WhatsApp/e-mail/horario nao aprovados, data de S1, mesmos assentos apos expirar, reativacao por suporte.
- Preco/prazo/meia/LGPD iguais a /meia-entrada e /privacidade (R$40/R$20, 15 min, cota 40%, self-service /conta).
- Erros mantem role=alert/foco atuais; M1 nao expoe existencia de pedido de terceiro (so o codigo que o cliente informou).

## Ao publicar (Suporte no mesmo ciclo)
Atualizar Playbook roteiros 4/7, FAQ (link /ajuda real, remover [PENDENTE] so do bloco A), macros 4/7 com a rota; medir no REGISTRO se tema repetido cai. S1 (Produto, P1 detalhado neste tick pelo CEO) e S3 (Seguranca revisar retencao) andam em paralelo pelos donos — Suporte nao reabre essas specs, so cobra desfecho via inbox/ceo/suporte.md.
