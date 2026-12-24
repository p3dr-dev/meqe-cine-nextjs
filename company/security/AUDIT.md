# Auditoria de Seguranca - Meqe Cine (ciclo 1, 2026-12-24)

Autor: Seguranca (sessao independente) | Escopo: leitura de codigo em lib/server,
app/api, database/migrations, proxy.ts, next.config.ts, specs P0-1/P0-2.
Metodo: evidencia = arquivo:linha ou comando/saida. Nenhum codigo editado.
Sem segredos neste documento (so nomes de variaveis e fallbacks dev publicos no codigo).

## Veredito executivo
Postura acima da media para o estagio: senhas scrypt, sessoes revogaveis no banco,
HMAC + timingSafeEqual, fail-closed em producao sem segredo >=32, rate limit
persistido, headers/CSP bons, SQL parametrizado, npm audit limpo. Riscos reais:
(1) enumeracao de conta por timing no login; (2) segredo unico para sessao de
cliente + bearer admin; (3) trilha de auditoria estreita (exports e login admin
fora); (4) retencao de snapshot de auditoria apos exclusao LGPD sem prazo;
(5) throttle so por IP (sem protecao por conta). Nada critico bloqueante.

## 1. Auth de cliente
- Senha: scrypt, salt 16B aleatorio, chave 64B, formato scrypt$salt$hash
  (lib/server/accounts.ts:34-46); verifica com timingSafeEqual. Min 8/max 200.
- Login generico INVALID_CREDENTIALS (accounts.ts loginAccount). FALHA: sem
  usuario nao roda scrypt -> timing revela se e-mail existe [A1 MED].
- Cadastro publico forca role customer (allowedRoles padrao); role no body
  ignorado (accounts.ts validatedAccount/createAccount; app/api/auth/cadastro).
- Troca de senha exige senha atual, difere da nova, revoga outras sessoes.
- Sem recuperacao de senha por e-mail (provedor pendente do fundador): reset
  so assistido pela equipe (admin). Aceitavel ate P1 e-mail.

## 2. Auth de admin
- Duas vias: (a) bearer CINEMA_ADMIN_TOKEN (segredo compartilhado, >=32B em
  prod senao 503, timingSafeEqual, lib/server/security.ts getAdminSecret/
  verifyAdminToken); (b) conta role=admin; (c) cookie admin meqe_admin 1h,
  HttpOnly SameSite=Strict Path=/api/admin, nonce no banco revogavel no logout.
- requireAdmin (accounts.ts) aceita bearer OU sessao admin OU usuario admin;
  rebaixamento vale na hora (role lido do banco a cada request).
- Todas as 29 rotas app/api conferidas: rotas /api/admin/* exigem requireAdmin;
  mutacoes com cookie exigem assertSameOrigin; bearer dispensa origin (correto,
  Authorization nao e ambiente). GETs admin sem sameOrigin = ok (sem cookie
  ambient de terceiros legivel; CORS ausente).
- Bearer de equipe e compartilhado: actor vira 'admin-token' -> sem
  nao-repudiacao individual [A9 INFO]. Rotacao = unico botao de revogacao.

## 3. Sessoes e revogacao
- Cliente: cookie meqe_user = expires.nonce.userId.HMAC, 8h, HttpOnly,
  SameSite=Lax, Secure em producao; nonce persistido com revoked_at/expires_at
  e conferido a cada request (accounts.ts createUserSessionCookie/
  getUserFromCookieValue). Renovacao: nenhuma (expira e reloga) - ok.
- Revogacao: logout, troca de senha (outras), reset admin (todas), admin
  revoga todas, autoatendimento lista (id opaco HMAC, nunca o nonce) e revoga
  especifica/outras sem derrubar a atual. Limpeza de expiradas so na criacao.
- Admin: nonce no banco, 1h, revogavel no logout (DELETE /api/admin/auth
  revoga admin+usuario). Registros expirados limpos so na emissao.
- FALHA MED: sessionSecret() do cliente = CINEMA_ADMIN_TOKEN, o mesmo do
  bearer admin (accounts.ts:24-30; security.ts getAdminSecret). Contextos
  HMAC distintos evitam confusao entre protocolos, mas vazar 1 segredo forja
  cliente+admin. Separar SESSION_SECRET [A2 MED].
- Fallbacks dev conhecidos em NODE_ENV=development (accounts.ts:28,
  security.ts:60,80): seguros so se dev nunca atender fora da maquina local;
  NODE_ENV errado em staging = segredo publico. Scripts dev logam o token
  gerado (scripts/dev-app.mjs:136, serve-local.mjs:116): tratar log como segredo.

## 4. Rate limit e abuso
- Auth: 5 tentativas/15min por prefixo conta/cadastro/senha/exclusao/admin,
  janela fixa persistida, limpeza 24h (security.ts enforceAuthRateLimit);
  login conta antes de verificar (sucesso tambem consome cota).
- Reserva: 3 pedidos/12 assentos/15min por hash HMAC do IP (booking.ts:431-451);
  sem bypass dev exceto MEQE_DEV_LAN=1. Retentativa idempotente nao consome.
- Origem: Vercel usa x-vercel-forwarded-for; fora, x-forwarded-for cru -
  em producao atras de proxy nao confiavel, IP e falsificavel [nota MED se
  deploy != Vercel]. Em producao sem RATE_LIMIT_SECRET >=32 -> 503 fail-closed.
- Lacunas: sem contador por conta (IP rotativo burla credential stuffing;
  IP compartilhado pune inocentes); sem rate limit em GET /api/pedidos/[id],
  /api/auth/me|dados|sessoes; janela fixa permite burst 2x na virada [A3/A6].

## 5. Pedidos, IDOR e PII exposta
- GET /api/pedidos/[id]: UUID como capability, retorna so id/titulo/status/
  valores/prazo/assentos - ZERO nome/telefone/e-mail (booking.ts
  getPublicOrder:583-627). Enumeracao inviavel (UUIDv4); vazamento do link =
  ver assentos/valores. Aceitavel; nao logar URL com id [A6 BAIXO].
- IDOR ok: minhas-reservas/dados/perfil/senha/cancelar escopam por sessao
  (user_id=$2), nunca por id vindo do body.
- Cadastro anonimo de reserva coleta nome/telefone/e-mail com aceite do aviso
  de dados (lib/shared/reservation.ts dataNoticeAccepted===true).

## 6. Auditoria e LGPD
- Auditoria de contas (0008/0009 + accounts.ts): account-created,
  role-promoted/demoted, sessions-revoked, password-reset, account-deleted,
  com snapshot nome/e-mail; painel+CSV admin-only. SOBRE-VIVE a exclusao.
- FORA da auditoria hoje: login/logout (cliente e admin), troca de senha do
  cliente, exclusao propria, settle/cancel/check-in de pedidos e EXPORTS CSV
  (contas/pedidos/auditoria tem PII e nao geram registro) [A4 MED].
- LGPD ok: /api/auth/dados exporta dados da propria conta (no-store);
  deleteOwnAccount exige senha, anonimiza pedidos (nome 'Conta excluida',
  tel '', e-mail NULL) e apaga a conta; /privacidade descreve hash 24h,
  sessao 8h, scrypt, direitos. Lacunas: snapshot de auditoria guarda e-mail
  apos exclusao sem prazo/politica [A4]; admin nao exclui conta COM pedidos
  (409 ACCOUNT_HAS_ORDERS) - sem caminho LGPD administrativo [A5 MED];
  retencao de pedidos definida so como 'prazo comercial' em /privacidade.
- Sem trilha de acesso ao /api/auth/dados alem da propria sessao (ok).

## 7. Segredos, headers, dependencias
- .gitignore cobre .env* (exceto .example) e backups/; .env.example so
  placeholders; DATABASE_URL com sslmode=require no exemplo. Pool com
  timeouts e log de erro sem credencial (lib/server/db.ts).
- Headers (next.config.ts): nosniff, DENY, Referrer strict-origin, COOP/CORP
  same-origin, Permissions-Policy restritivo, HSTS prod 31536000 (sem
  includeSubDomains [A8 BAIXO]). CSP por nonce strict-dynamic (proxy.ts);
  style 'unsafe-inline' residual.
- Dependencias: 'npm.cmd audit --json' 2026-12-24 = 0 info/low/moderate/
  high/critical (169 deps; prod 53). Superficie pequena (next 16.5.1,
  react 19, pg, @vercel/functions). Re-auditar a cada ciclo.

## 8. Parecer P0-1 (funil anonimo, RF-2, retencao 90d) - APROVAR COM CONDICOES
Estado: NAO implementado (sem app/api/eventos, sem lib/shared/track.ts,
verificado 2026-12-24) - parecer e sobre a spec/contrato.
Condicoes de seguranca para o Backend (spec P0-1 + EVENT-CONTRACT):
1. Servidor reconstrói o objeto sanitizado (allowlist, tipos/faixas do
   contrato); nunca grava JSON cru nem loga corpo; rota normalizada por
   template, nunca path cru (anti-UUID/PII); ignorar Cookie/Authorization.
2. Reconciliar RF-1 ('204 sempre') x contrato (400/403/413/429/503):
   prefiro 204-always ao publico (sem oraculo de validacao); erros so log.
   Decisao do CEO registrada antes de codar.
3. Rate limit proprio 60/15min por IP-HMAC + purga 24h; retencao 90d na
   insercao (CA-5) - aceito, mas insercao rara deixa velho parado: baixa VM.
4. Quase-identificador: screening_id + created_at preciso + total_cents pode
   isolar 1 compra p/ insider com acesso aos pedidos. Mitigar: created_at
   truncado a hora (ou dia) na tabela de eventos e celula <5 fora do painel.
5. Marcar is_test no SERVIDOR (env), nunca campo vindo do cliente (RF-7).
6. DNT=1 nao envia (cliente); sendBeacon so application/json (reusa
   parseJsonBody), sem text/plain; atualizar /privacidade (RF-8) ANTES do go.
7. CA-3 (auditoria de 100 eventos sem PII) e meu aceite pos-implementacao.

## 9. Parecer P0-2 (limites de renovacao) - APROVAR COM CONDICOES
Endereco a interpretacao do BOARD: renovacao so ate starts_at-2h, pedido held
nao expirado; criacao mantem margem 15min. Condicoes:
1. Autorizacao: dono da conta (sessao) quando user_id existir; UUID-capability
   apenas para pedido anonimo (mesmo modelo do getPublicOrder). Nunca aceitar
   user_id do body.
2. Atomicidade: SELECT ... FOR UPDATE do pedido (+expirar antes, na tx),
   status=held e expires_at>now senao 409/410; novo prazo =
   min(now+60min, starts_at-2h) e ESTRITAMENTE maior que o atual (monotonico);
   gravar orders.expires_at e seats.hold_expires_at na mesma tx.
3. Anti-abuso (spec 2/pedido + 6/origem/hora): contador no pedido e contador
   por origem em janela propria, incrementado ANTES de estender, dentro da
   tx; nao reutilizar cota de criacao. Renovacao bloqueia assento = vetor de
   inventario travado: tetos acima sao o controle; monitorar renovacoes.
4. Idempotency-Key na renovacao (retry nao gasta cota nem estende 2x, CA-9).
5. Concorrencia com pagar/cancelar: mesma linha FOR UPDATE (confirmar lock
   em settleOrder na revisao do codigo entregue).
6. Sem nova PII/log de body; resposta so novo prazo/status.

## Backlog (tarefas via CEO; nao edito codigo de features)
- A1 MED Backend: login sem usuario roda scrypt dummy (timing uniforme).
- A2 MED Backend: SESSION_SECRET proprio, distinto do admin token; rotacao.
- A3 MED Backend: throttle por conta alem do IP (falhas), backoff; nao contar
  sucesso na cota de login.
- A4 MED Backend: auditar login admin, exports CSV, settle/cancel/check-in,
  senha/exclusao proprias; prazo de retencao do snapshot pos-exclusao.
- A5 MED Backend/Produto: exclusao admin de conta com pedidos via anonimizacao
  (como deleteOwnAccount) em vez de 409 seco.
- A6 BAIXO Backend: rate limit em GET /api/pedidos/[id] e GETs de auth/dados.
- A7 BAIXO Backend/Produto: senha minima 8 -> 12 recomendada (comunicado UX).
- A8 BAIXO Backend: HSTS includeSubDomains; reduzir CSP unsafe-inline.
- A9 INFO CTO/CEO: bearer admin por operador (nao-repudiacao) - futuro.
- A10 INFO DevOps: confirmar proxy/IP confiavel no deploy (x-forwarded-for).
Proximo ciclo: re-auditar diffs P0-1/P0-2 quando entregues; varrer
scripts/db-backup (cifragem/retenção de backup) com DevOps; CA-3 pos P0-1.

## 10. Ciclo 2 (2026-12-24) - Backup/restore/migrate
- B1 MED (DevOps): db-backup.mjs grava JSON PLAINTEXT de todas as tabelas
  (inclui password_hash, PII de compradores, nonces de sessao) em backups/,
  sem criptografia, sem checksum/HMAC de integridade, sem permissao restritiva
  explicita. BACKUP-POLICY.md ja reconhece: sem criptografia/copia externa hoje.
  Recomendacao: criptografar (chave fora do repo/disco do dump) ou ao menos
  ACL restrita + SHA-256 do arquivo registrado; nunca incluir em pacote/chat.
- B2 MED (DevOps): db-restore.mjs confia em nomes de tabela/coluna do JSON
  (identificadores interpolados) e faz TRUNCATE CASCADE apos so checar
  formato===1. Dump adulterado/valido-porem-errado = perda de dados.
  Recomendacao: allowlist cinema_* (+schema_migrations), conferir contagens/
  checksum antes do TRUNCATE, backup pre-restore obrigatorio (policy ja exige).
- B3 BAIXO: restore le JSON inteiro sem limite de tamanho (operador local
  confiavel; risco baixo). migrate.mjs: advisory lock e log generico bons;
  sem checksum de migration aplicada (editar SQL aplicado passa despercebido).
- Positivo: snapshot REPEATABLE READ READ ONLY no backup; restore em transacao
  com rollback; restore testado 24/12 PASS 2x conforme BACKUP-POLICY.md.
