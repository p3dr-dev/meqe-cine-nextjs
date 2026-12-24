# GT-SEC-01 - Parecer final de desenho RF-2/RF-5 (/api/eventos, G-01)
Revisor: Seguranca | Data: 2026-12-24 | Destinatario: CEO (liberar GT-BE-01 ao Backend)
Fontes: SPEC P0-1 (RF-1..RF-10), EVENT-CONTRACT §2-13, G01-VALIDATION §7, AUDIT.md §8/§14.
Estado: endpoint/tabela/client NAO existem (verificado por grep) - parecer e de DESENHO.

## Veredito: LIBERAR GT-BE-01 COM CONDICOES MANDATORIAS (nao liberar sem elas)
Seguranca nao bloqueia o desenho first-party sem PII; bloqueia deploy se qualquer
condicao abaixo falhar na homologacao GT-SEC-01 pos-implementacao.

### RF-2 (sem PII) - decisoes mandatorias
1. Servidor RECONSTROI o evento: allowlist de nomes (10 do contrato), props por
   evento com tipo/faixa/enum (§4), chave extra ou invalida DESCARTADA (nunca
   gravar JSON cru do cliente). screening_id so regex publica; total_cents inteiro
   0..40000; error_code so enum §6.
2. path: ignorar valor cru; gravar so template §5 (/reserva/:id etc). Query string
   nunca. UUID de pedido, order_id e qualquer id de conta sao proibidos em path/props.
3. Proibido ler/gravar: IP (so HMAC p/ rate limit, em tabela separada), User-Agent,
   Cookie, Authorization, referrer completo, texto livre, nome/telefone/e-mail.
   Nao logar corpo (nem erro de validacao com payload).
4. is_test: coluna server-side derivada do ambiente (ex.: NODE_ENV != production
   ou env explicita), nunca campo aceito do cliente; painel de prod exclui is_test.

### RF-5 (retencao 90 dias) e transporte
5. DELETE de eventos >90d na propria insercao (mesma transacao/statement), alem
   do purge 24h do rate-limit proprio. Aceito com ressalva documentada: sem
   insercao, dado velho dorme ate a proxima; job/backup nao limpa evento (gap
   registrado em G01-VALIDATION §7.7, aceitavel no volume inicial).
6. Rate limit proprio: 60 eventos/15min por HMAC(RATE_LIMIT_SECRET, IP) via
   getRateLimitIdentity existente; tabela separada; excedeu -> 429.
7. Resposta: recomendo ao CEO decidir 204-always p/ erro semantico (nome/prop
   invalido: descarta e 204) mantendo codigos de transporte do contrato
   (400 JSON malformado, 403 origem, 413 >1KB, 429, 503 sem segredo). Isso exige
   ajustar a matriz §11 (hoje nome desconhecido=400) ANTES de codar os testes.
   Sem essa decisao registrada, Backend segue o contrato literal e eu reavalio.
8. Cliente (GT-FE-07): sendBeacon so com Blob application/json (reusa parser
   existente, cap 1KB); DNT=1 nao envia; track nunca lanca/travar reserva (RF-3/RF-4).
9. Painel (GT-DA-01): somente agregados, celula minima 5 (HAVING no SQL, por
   screening_id inclusive); nunca exportar linha individual de evento; created_at
   completo fica restrito ao admin (agregacao diaria SP no painel).
10. /privacidade: publicar frase do contrato §12 somente junto do go-live.

## Homologacao GT-SEC-01 (gate de deploy, pos-GT-BE-01)
- Matriz EVENT-CONTRACT §11 verde (com a decisao do item 7 aplicada).
- Varredura PII: SELECT COUNT(*) path/props contendo UUID, "@" ou 10+ digitos
  sequenciais = 0; CA-3 da spec P0-1 (100 eventos reais sem campo proibido).
- Retencao provada: seed 91d + insercao valida -> linha antiga some (CA-5).
- Rate limit provado: 61o evento na janela -> 429 (caso ABUSE RF-?/QA).
Seguranca assina GT-SEC-01 somente com essa evidencia; ate la status = PENDENTE.
