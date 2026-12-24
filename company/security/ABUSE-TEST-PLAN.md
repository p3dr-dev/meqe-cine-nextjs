# Plano de Testes de Abuso - rate-limit e revogacao de sessao (para QA executar)

Dono da especificacao: Seguranca | Executor: QA (tests/ e da QA; este plano nao e codigo)
Data: 2026-12-24 | Base: lib/server/security.ts (enforceAuthRateLimit), lib/server/accounts.ts, lib/server/booking.ts:431-459
Constantes: auth 5 tentativas/15min por prefixo de identidade; reserva 3 pedidos e 12 assentos/15min; janela fixa alinhada (piso 15min); contadores no banco.

## Pre-condicoes obrigatorias (senão o teste mente)
1. Servidor proprio em porta 3100+ (nunca 3000), encerrado ao fim. BASE_URL propria.
2. MEQE_DEV_LAN=1 no servidor de teste: sem isso, em development, enforceAuthRateLimit
   retorna cedo (security.ts) e enforceRateLimit de reservas idem (booking.ts:431) -
   o teste passaria falso-positivo de "sem limite" ou nao exercitaria o codigo real.
3. Segredos de teste >=32 chars via ambiente do processo (CINEMA_ADMIN_TOKEN,
   RATE_LIMIT_SECRET, APP_BASE_URL=http://127.0.0.1:<porta>); nunca commitar/imprimir.
4. Toda requisicao mutante com header Origin exatamente igual a APP_BASE_URL
   (assertSameOrigin). Sem Origin -> 403 INVALID_ORIGIN e nao conta no rate limit.
5. Banco de teste descartavel/limpo; registrar seed (contas/sessao) no relatorio da QA.

## RL - Rate limit de autenticacao (prefixos conta:/cadastro:/senha:/exclusao:/admin:)
- RL-01 (gate): login com senha errada, mesma origem: tentativas 1-5 -> 401
  INVALID_CREDENTIALS; 6a na mesma janela -> 429 RATE_LIMITED. Evidencia: status+codigo.
- RL-02 (comportamento atual A3): apos 5 falhas, login CORRETO -> 429 (cota conta
  antes de verificar). Registrar como conhecido; se A3 for corrigido, este caso inverte.
- RL-03: baldes independentes: estourar conta: nao bloqueia cadastro: nem admin:.
- RL-04: cadastro de contas: 6o POST /api/auth/cadastro na janela -> 429.
- RL-05: admin: POST /api/admin/auth token errado 6o -> 429; token certo apos tambem 429.
- RL-06 (deterministico, preferir a esperar virada de janela): semear linha em
  cinema_admin_login_rate_limits com (ip_hash da identidade, window_start=janela
  atual, attempt_count=5) via SQL de teste; proxima tentativa -> 429. E provar que
  linha com window_start 16min atras nao conta (janela nova -> 401/200 normal).
- RL-07 (gate): persistencia: estourar RL-01, reiniciar SO o servidor de teste
  (mesmo banco), repetir -> continua 429 (contador e do banco, nao da memoria).

## RL - Rate limit de reservas (identidade = HMAC(IP), sem prefixo de conta)
- RL-08 (gate): 3 criacoes OK (201/200), 4a criacao distinta na janela -> 429 RATE_LIMITED.
- RL-09: teto de assentos: pedidos ate somar 12 assentos OK; pedido que soma 13o assento -> 429.
- RL-10: retry idempotente (mesmo Idempotency-Key + mesmo payload) NAO consome cota:
  repetir apos estourar -> 200 reused (pre-check booking.ts:459), nao 429.
- RL-11 (limitacao conhecida A3/A10): rotacionar X-Forwarded-For (fora da Vercel)
  muda a identidade e burla o limite. Registrar como achado esperado hoje; gate de
  producao depende de proxy confiavel (A10), nao reprovar o build local por isto.

## SR - Revogacao de sessao de cliente
- SR-01 (gate): login (cookie A) -> GET /api/auth/me ok; POST /api/auth/logout;
  reusar cookie A -> me={user:null} e rota protegida -> 401.
- SR-02 (gate): dois logins (cookies A e B); trocar senha via A (senha atual ok)
  -> B invalido (401/null), A continua valido; login com senha antiga -> 401.
- SR-03: reset assistido: admin redefine senha da conta -> todas as sessoes caem;
  senha antiga 401, nova 200.
- SR-04: admin revoga sessoes da conta (endpoint admin de sessoes) -> cookie do
  cliente passa a 401/null; login novo funciona.
- SR-05: lista de sessoes: GET /api/auth/sessoes nao expoe nonce (id opaco, !=
  qualquer parte do cookie), marca current=true so na sua; strings do cookie
  (nonce/assinatura) ausentes do JSON (assert por varredura no corpo).
- SR-06: DELETE /api/auth/sessoes/<id-opaco> de outra sessao -> revoga so ela;
  tentar revogar a atual por aqui -> 409 CURRENT_SESSION; DELETE /api/auth/sessoes
  (outras) mantem a atual e total cai.
- SR-07: exclusao propria (conta sem pedidos, senha confirmada) -> cookie antigo
  nao autentica mais (me=null) e login 401.

## SR - Sessao admin e papeis
- SR-08 (gate): POST /api/admin/auth (token) emite cookie Path=/api/admin;
  GET /api/admin/auth com cookie -> 200; DELETE (logout) revoga nonce ->
  reusar cookie -> 401. Assinatura adulterada (1 char) -> 401. Nonce inventado
  sem registro no banco -> 401.
- SR-09 (gate): rebaixamento imediato: usuario admin logado acessa GET
  /api/admin/contas (200); outro admin rebaixa p/ customer via PATCH; mesmo
  cookie -> /api/admin/* 401, mas /api/auth/me continua autenticado como customer.
- SR-10: auto-protecoes: admin nao muda o proprio papel (409 SELF_ROLE_CHANGE)
  nem se exclui pela rota admin (409 SELF_ACCOUNT_DELETE).
- SR-11: fixacao: dois logins seguidos geram cookies/nonces distintos.
- SR-12: flags do Set-Cookie: cliente HttpOnly + SameSite=Lax + Path=/; admin
  HttpOnly + SameSite=Strict + Path=/api/admin. Secure: presente so com
  NODE_ENV=production (em dev ausente e esperado; assert conforme ambiente).

## Ordem de execucao e aceite
1. Gates primeiro: RL-01, RL-07, RL-08, SR-01, SR-02, SR-08, SR-09.
2. QA registra por caso: id, comando/arquivo de teste, status obtido x esperado, PASS/FAIL.
3. Qualquer FAIL de gate volta ao Backend via CEO; timeout de janela usa RL-06 (nao dormir 15min).
4. Encerrar servidor de teste e remover banco/segredos temporarios ao fim.

## IDOR - isolamento entre contas e rotas publicas (adendo 2026-12-24)
Pre-condicao extra: duas contas cliente A e B (seed), um pedido de B conhecido de A.
- ID-01 (gate): GET /api/pedidos/<uuid-B> sem sessao -> 200 mas corpo SEM campos
  de comprador (assert: sem buyerName/buyerPhone/buyerEmail/phone/email/name de
  comprador; so id/titulo/status/valores/prazo/itens).
- ID-02 (gate): GET /api/minhas-reservas com sessao de A -> todos os itens sao de A
  (nenhum pedido de B); sem sessao -> 401.
- ID-03 (gate): DELETE /api/minhas-reservas/<id-B> com sessao de A -> 404 e o
  pedido de B permanece held (conferir via B/minhas-reservas).
- ID-04: GET /api/auth/dados com sessao de A contem apenas e-mail/pedidos de A;
  com sessao de B nao contem dados de A (varredura cruzada por e-mail/telefone).
- ID-05: POST /api/auth/perfil de A com body {name, phone, id:<B>, email:<B>, role:"admin"}
  -> apenas name/phone de A mudam; role de A continua customer; /api/auth/me de B inalterado.
- ID-06: POST /api/auth/senha e DELETE /api/auth/conta de A ignoram qualquer
  userId do body (so agem sobre a sessao).
- ID-07 (gate): sessao customer em GET /api/admin/contas, /api/admin/pedidos,
  /api/admin/auditoria e PATCH /api/admin/pedidos/<id> -> 401 em todos.
- ID-08: DELETE /api/auth/sessoes/<id-opaco-da-sessao-de-B> com sessao de A -> 404
  SESSION_NOT_FOUND (escopo por user_id) e sessao de B segue valida.
- ID-09: ids malformados (nao-UUID) em /api/pedidos/<x>, /api/admin/contas/<x>,
  /api/minhas-reservas/<x> -> 404, sem distinguir "malformado" de "inexistente".
Ordem: executar apos baseline da suite; gates ID-01/02/03/07 primeiro.

## EV - Eventos G-01 (adendo homologacao ciclo 14, pos-baseline)
- EV-01: 61o POST /api/eventos mesma origem/janela -> 204 sem gravar (decisao CEO 204-sempre; quota 60/15min proprio).
- EV-02: com DNT=1 no navegador (GT-FE-07): nenhum request; header DNT=1 direto na rota: 204 sem gravar.
- EV-03: payload com props de PII (email/order_id): 204 e linha gravada SEM essas chaves; path com UUID gravado como template.
