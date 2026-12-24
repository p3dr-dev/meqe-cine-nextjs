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

## 11. Ciclo 3 (2026-12-24) - Reauditoria P0-1/P0-2 + scripts operacionais
- P0-1 segue NAO implementado: sem app/api/eventos/route.ts, sem
  lib/shared/track.ts, migrations param em 0009 (sem cinema_growth_events).
  Parecer §8 permanece; CA-3 aguarda entrega do Backend.
- P0-2 segue NAO implementado: booking.ts so tem HOLD_MINUTES=15 (linhas
  13,221,510), sem hold_minutes/renovacao. Parecer §9 permanece.
- Positivo p/ P0-2: settleOrder ja trava screening+pedido FOR UPDATE
  (booking.ts:936,944) antes de expirar/conferir status - padrao de lock que
  a renovacao deve reusar (mesma ordem de locks, sem deadlock).
- scripts/db-helper.mjs: retry so em ECONNRESET (5x, backoff), pool max=1,
  erro sem connection string. BAIXO: pool sem timeouts de query (backup pode
  travar pendurado); retry de work() nao deve ser reusado em escrita nao
  idempotente fora do restore (restore e recarga total, idempotente).
- scripts/ops-status.mjs: somente leitura (TCP+GET limitados, corpo cap 4KB);
  imprime nome de dumps (data/hora - baixa sensibilidade). GET em :3000 e
  leitura, nao altera o processo protegido. Sem segredos no codigo.
- Dependencias re-check: npm.cmd audit --json = 0 vulnerabilidades (exit 0).

## 12. Ciclo 4 (2026-12-24) - GET /api/health
- Rota existe (app/api/health/route.ts): sem auth, no-store, payload generico, erro interno nunca exposto, timeout 2s via Promise.race. Aprovado.
- BAIXO: Promise.race nao cancela a query (segue no pool ate statement_timeout); endpoint sem rate limit pode ser martelado com SELECT 1 (barato, pool max 5 mitiga). Aceitar ou limitar no proxy futuro.

## 13. Ciclo 5 (2026-12-24) - Superficie cliente: env e armazenamento local
- NEXT_PUBLIC_* : ZERO ocorrencias em app/lib/components (grep 2026-12-24) - nenhum segredo/URL interna vaza ao bundle cliente por essa via.
- localStorage: so UUIDs de pedidos (max 20, lib/shared/saved-orders.ts) e flag de PWA dispensado. Sem nome/telefone/e-mail no aparelho alem do que a propria pessoa digitou. Consistente com /privacidade.
- Ressalva (modelo atual): UUID de pedido em localStorage e acessivel a qualquer XSS futuro; CSP nonce+strict-dynamic (proxy.ts) e a mitigacao. Se P0-2 renovacao usar capability UUID, este vetor vale igual.

## 14. Fechamento (2026-12-24) - GT-SEC-01 (G-01 sem PII), P0-2 e plano de abuso
- GT-SEC-01 (Growth, company/inbox/ceo/growth.md:34): "revisar tabela/endpoint/
  painel e varredura de PII (EVENT-CONTRACT §11-12) antes de qualquer deploy
  com G-01". Status SEGURANCA: **PENDENTE - bloqueado por entrega**.
- Achado confirmado por grep em 2026-12-24: **/api/eventos inexistente**
  (sem rota, sem lib/shared/track.ts, sem cinema_growth_events; migrations
  ate 0009). Logo nao ha o que homologar em GT-SEC-01 ainda - parecer §8
  (aprovar com condicoes) e o checklist de aceite abaixo.
- Checklist GT-SEC-01 (bloqueia deploy G-01 ate OK): (a) validador servidor
  allowlist+rewrite de path (EVENT-CONTRACT §4/§5) cobrindo matriz §11;
  (b) retencao 90d+RL 60/15min proprios (§7) testados; (c) varredura PII §11
  (0 linhas com UUID/@/10+ digitos em path/props) + CA-3 (100 eventos);
  (d) painel so agregado min 5/celula (§12); (e) /privacidade atualizada (§12);
  (f) ambiguidades G01-VALIDATION §7 itens 1-3 decididas pelo CEO
  (204-always recomendado; balde proprio 60/15min; path normalizado).
- P0-2 (resumo §9): limites 2 renovacoes/pedido + 6/origem/hora, teto
  starts_at-2h so na renovacao, FOR UPDATE + monotonicidade + idempotency;
  padrao de lock ja existe em settleOrder (booking.ts:936,944).
- Plano de abuso especificado para QA: company/security/ABUSE-TEST-PLAN.md
  (RL-01..11, SR-01..12; gates RL-01/07/08, SR-01/02/08/09; exige
  MEQE_DEV_LAN=1 e porta 3100+). Execucao e da QA (tests/); reauditoria minha.
- npm audit: 0 vulnerabilidades (checks ciclicos 1 e 3, exit 0).
## 15. Ciclo 7 (2026-12-24) - Re-verificacao pos-despacho B1-B3 / P0-1 / P0-2 / GT-SEC-01
- B1-B3 DESPACHADOS ao DevOps pelo CEO; nao aplicados ate esta verificacao:
  db-backup segue JSON plaintext, script sem checksum (scripts/db-backup.mjs) - mitigacao parcial operacional: DevOps registra SHA-256 do dump no seu relatorio (certutil, 2026-12-24),
  db-restore segue TRUNCATE com identificadores do JSON (db-restore.mjs).
  Revisao do resultado quando DevOps entregar (seguranca revisa, nao executa).
- db-helper.mjs reconfirmado: retry ECONNRESET 5x, pool max=1, sem
  statement/query timeout (BAIXO §11 permanece). ops-status.mjs reconfirmado:
  somente leitura, sem nomes de segredos no codigo.
- P0-1: /api/eventos e track.ts continuam inexistentes; migrations ate 0009.
- P0-2: sem renovacao/hold_minutes em booking.ts (grep vazio).
- GT-SEC-01: segue PENDENTE (checklist §14); pareceres §8/§9 inalterados.
## 16. Ciclo 8 (2026-12-24) - scripts/health-check-ephemeral.mjs (DevOps) revisado
- APROVADO com notas BAIXO. Positivo: valida portas >=3100 (!=3000/54328),
  precheck da :3000, mata a arvore se dev-app ocupar a 3000, copia isolada do
  banco removida no finally (guarda de basename), sanitize() mascara credencial
  de URL e linhas TOKEN/SECRET antes de logar saida de filhos.
- Notas: copia .local-db-healthtest-* contem PII em claro enquanto existe
  (coberta por .local-db* no .gitignore; crash entre cp e finally a deixa -
  limpar em incidente); --keep mantem a copia por escolha do operador.
- B1 parcial operacional: DevOps registra SHA-256 do dump no relatorio dele
  (integridade), mas criptografia (B1) e allowlist/checksum no restore (B2)
  seguem pendentes no script.
## 17. Ciclo 12 (2026-12-24) - Auditoria scripts/dev-app.mjs e scripts/serve-local.mjs
Positivo (evidencia: leitura integral dos dois scripts):
- Ambos recusam DATABASE_URL nao-local (hostname so localhost/127.0.0.1/[::1]):
  script local nao aponta p/ banco de producao por engano. MIGRATION_DATABASE_URL
  forcada p/ a mesma URL local; PGPOOL_MAX=1.
- Segredo ausente ou placeholder (replace-with-) -> randomBytes(32) base64url
  (256 bits) em memoria, por boot, nunca gravado em disco/.env: CINEMA_ADMIN_TOKEN
  e RATE_LIMIT_SECRET nos dois scripts. Serve-local forca NODE_ENV=production e
  mesmo assim gera segredo >=32 (fail-closed do app preservado, nao burlado).
- Erros lancados nao incluem URL/credencial. Porta: varre ocupacao sem matar
  processo (3000 ocupada -> proxima), respeitando o processo externo.
Riscos (scripts sao do DevOps; correcao via CEO):
- D1 MED: bind 0.0.0.0 sempre + URLs de LAN impressas; dev-app forca
  MEQE_DEV_LAN=1 e amplia MEQE_DEV_ALLOWED_HOSTS p/ todos os IPv4 da rede.
  Dev em HTTP na LAN: cookies/token trafegam em claro p/ quem estiver na rede.
  Recomendacao: padrao 127.0.0.1; LAN so com flag explicita + aviso.
- D2 MED/BAIXO: token admin gerado e impresso em claro no console (dev-app:136,
  serve-local:116). Console/screenshot/log de terminal = segredo. Preferir
  fingerprint (ultimos 4) ou arquivo local ignorado pelo git com aviso.
- D3 BAIXO: serve-local em production + HTTP de LAN => cookie Secure nao vai
  em http://<ip-lan> (login da LAN quebra; localhost ok). Documentar p/ nao
  "corrigirem" desligando Secure.
- D4 BAIXO/INFO: dev-app loadEnvConfig(cwd, true) pode sobrepor segredo
  injetado por ambiente com valor de .env* local - precedencia deve ser
  documentada; nunca colar token de producao em .env.local (vale p/ o app dev).
- Nota: token gerado e o mesmo p/ bearer admin e assinatura de sessao de
  cliente (A2) tambem no modo local.
Homologacoes GT-SEC-01 (P0-1) e B1-B3 seguem nao entregues ate nova verificacao;
roteiro GT-SEC-01-HOMOLOGACAO.md e criterios B1-B3 (§10/§15) armados.
