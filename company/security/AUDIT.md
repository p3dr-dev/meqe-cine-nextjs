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
## 18. Ciclo 13 (2026-12-24) - HOMOLOGACAO GT-SEC-01 + aceite B1-B3 (com ressalvas)
### GT-SEC-01 / GT-BE-01: APROVADO COM RESSALVAS (assinado pela Seguranca)
Decisao CEO ratificada: RF-1 "204 sempre" prevalece - registrada como ressalva
de desenho aceita, NAO bloqueio. app/api/eventos/route.ts: catch-all -> 204
no-store; origem/DNT-header/quota/corpo/JSON/validador/falha interna apenas
descartam; corpo nunca logado; nenhum cookie lido/emitido.
Evidencia executada pela Seguranca: tests/backend-growth-events.test.ts 8/8 PASS
(node --import tsx --test, exit 0), incluindo retencao >90d na insercao (CA-5),
is_test server-side, path template e descarte de PII conhecida.
Conformidades: validador RECONSTROI por allowlist (lib/shared/growth-events.ts
faixas/enums/screening_id; probe: order_id descartado, /reserva/<uuid>?query ->
/reserva/:id); migration 0010 sem FK/coluna de identidade; retencao DELETE >90d
na mesma tx (lib/server/growth-events.ts); RL proprio 60/15min em tabela
separada com purge 24h; is_test = NODE_ENV!=production ou flag server-side.
Ressalvas:
- R1 BAIXO (Backend): nomes da cadeia prototype passam como evento aceito
  (__proto__/constructor/toString -> {name,path:other,props:{}}; probe executado
  via tsx). Impacto: poluicao analitica, sem bypass de PII (props vazias).
  Correcao 1 linha: Object.hasOwn(GROWTH_EVENT_PROPS, name) + teste.
- R2 INFO: cliente GT-FE-07 (lib/shared/track.ts) ainda inexistente - funil nao
  emite ate o Frontend; CA-2 E2E pendente de FE/QA. Servidor homologado.
- R3 INFO: quota consumida antes da validacao (anti-flood, ok); descartes sao
  silenciosos (sem contador interno) - observabilidade futura sem PII.
### B1-B3 (DevOps): ACEITO COM RESSALVAS
- B1 integridade ACEITO: SHA-256 canonico embutido no dump (scripts/
  db-dump-integrity.mjs), modo 0o600 + icacls restritivo no Windows.
  RESSALVA: nao e HMAC nem criptografia (doc do modulo honesto) - dump segue
  plaintext; cifragem aguarda decisao de chave CEO/Pedro. ACL falhar so avisa.
- B2 ACEITO: validateDumpStructure (allowlist cinema_*, identificadores,
  duplicatas, chaves==colunas) + conferencia dump x schema real pre-TRUNCATE +
  quoteIdentifier em TRUNCATE/INSERT + checksum verificado ANTES de escrever
  (divergencia -> recusa sem escrita) + guarda :54328 exige MEQE_ALLOW_LIVE_RESTORE=1.
  RESSALVA: dump legado sem checksum e aceito com aviso salvo
  MEQE_REQUIRE_CHECKSUM=1 - virar padrao apos expirar dumps pre-B1 (>30d/policy).
- B3 ACEITO PARCIAL: limite 256MiB via stat antes de ler. RESSALVA: migrate.mjs
  segue sem checksum de migration aplicada (migChecksum=false).
- Sem testes unitarios dedicados de db-dump-integrity (grep tests/) - QA/DevOps
  adicionar casos (adulterado, tabela fora allowlist, legado, >256MiB).
## 19. Ciclo 14 (2026-12-24) - Execucao GT-SEC-01-HOMOLOGACAO + matriz B1-B3 (independente)
GT-BE-01 (pos-ratificacao 204-sempre CEO):
- Suite do Backend reexecutada pela Seguranca: tests/backend-growth-events.test.ts
  8/8 PASS (allowlist rebuild, PII descartada, enums, path template, is_test
  server-side, CA-5 retencao >90d em PGlite com migration 0010 real).
- Varredura PII executada em copia do .local-db via PGlite: tabela
  cinema_growth_events AUSENTE neste DB (migration 0010 nao aplicada aqui,
  0 eventos p/ varrer) - scan SQL do roteiro pronto; protecao evidenciada
  pelos testes que gravam via validador+SQL reais e conferem a linha limpa.
- DNT: rota checa header dnt e descarta (204); cliente GT-FE-07 (track.ts)
  ainda inexistente -> DNT de navegador e CA-2/E2E seguem pendentes FE/QA.
- Rate limit proprio: quota 60/15min HMAC em tabela separada existe no codigo
  (lib/server/growth-events.ts) e a rota descarta com 204 ao exceder (decisao
  CEO); probe HTTP do 61o evento nao executado ao vivo (sem servidor novo
  levantado por mim) - fica no plano de abuso EV-01 p/ QA pos-baseline.
- R1 BAIXO segue ABERTO: Object.hasOwn nao aplicado (lib/shared/growth-events.ts
  lookup direto); re-teste apos fix do Backend.
Matriz B (probe independente executado, 9/9 PASS via scripts/db-dump-integrity.mjs):
- valido: checksum confere + estrutura limpa.
- adulterado (linha trocada, checksum velho): verify -> diverge (restore recusa antes de escrever).
- malicioso (tabela com injecao) com checksum RECALCULADO: checksum passaria,
  allowlist cinema_* barra na estrutura - barreira correta comprovada.
- tabela fora de cinema_* idem; coluna invalida e linha com chave extra barradas.
- legado sem checksum: present=false -> regra atual aviso (ou recusa com
  MEQE_REQUIRE_CHECKSUM=1), conforme BACKUP-POLICY.
Aceites §18 mantidos; nada rebaixado. Refs:
- app/api/eventos/route.ts:2 import { consumeGrowthEventQuota, storeGrowthEvent } from '@/lib/server/growth-events';
- app/api/eventos/route.ts:3 import { assertSameOrigin, getRateLimitIdentity } from '@/lib/server/security';
- app/api/eventos/route.ts:7 function noContent(): Response {
- app/api/eventos/route.ts:8 return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
- app/api/eventos/route.ts:49 /** POST /api/eventos: funil anonimo first-party (RF-1..RF-5). Responde 204 SEMPRE (decisao do CEO):
- app/api/eventos/route.ts:54 assertSameOrigin(request);
- app/api/eventos/route.ts:55 if (request.headers.get('dnt') === '1') return noContent();
- app/api/eventos/route.ts:57 if (!(await consumeGrowthEventQuota(identity))) return noContent();
- app/api/eventos/route.ts:59 if (text === null) return noContent();
- app/api/eventos/route.ts:64 return noContent();
- app/api/eventos/route.ts:67 if (!event) return noContent();
- app/api/eventos/route.ts:68 await storeGrowthEvent(event);
- app/api/eventos/route.ts:72 return noContent();
- lib/shared/growth-events.ts:26 export const GROWTH_EVENT_PROPS: Record<string, Record<string, PropRule>> = {
- lib/shared/growth-events.ts:52 export function normalizeGrowthPath(value: unknown): string {
- lib/shared/growth-events.ts:70 export function validateGrowthEvent(input: unknown): GrowthEvent | null {
- lib/shared/growth-events.ts:74 const allowed = GROWTH_EVENT_PROPS[body.name];
- lib/shared/growth-events.ts:88 return { name: body.name, path: normalizeGrowthPath(body.path), props };
- lib/shared/growth-events.ts:92 export function growthEventIsTest(nodeEnv: string | undefined, explicitFlag: string | undefined): boolean {
- lib/server/growth-events.ts:5 export const DELETE_OLD_GROWTH_EVENTS_SQL = `DELETE FROM cinema_growth_events WHERE created_at < NOW() - INTERVAL '90 da
- lib/server/growth-events.ts:7 export const GROWTH_EVENT_RATE_LIMIT_PER_WINDOW = 60;
- lib/server/growth-events.ts:12 export async function storeGrowthEvent(event: GrowthEvent): Promise<void> {
- lib/server/growth-events.ts:16 await client.query(DELETE_OLD_GROWTH_EVENTS_SQL);
- lib/server/growth-events.ts:21 export async function consumeGrowthEventQuota(identityHash: string): Promise<boolean> {
- lib/server/growth-events.ts:35 return result.rows[0].event_count <= GROWTH_EVENT_RATE_LIMIT_PER_WINDOW;
- scripts/db-dump-integrity.mjs:10 export const TABLE_ALLOWLIST = /^cinema_[a-z0-9_]+$/;
- scripts/db-dump-integrity.mjs:33 export function computeDumpChecksum(dump) {
- scripts/db-dump-integrity.mjs:37 export function verifyDumpChecksum(dump) {
## 20. Ciclo 15 (2026-12-24) - RE-HOMOLOGACAO pos-fix R1 + aceite final B1-B3
### GT-SEC-01: R1 CORRIGIDO E CONFIRMADO por probe pos-fix (tsx, executado)
- lib/shared/growth-events.ts:81 Set GROWTH_EVENT_NAMES.has (l.50) substitui o
  lookup em Record; :53 DANGEROUS_PROP_KEYS; :89 props = Object.create(null).
- Probe: __proto__/constructor/toString/hasOwnProperty/valueOf -> null (todos);
  evento valido reconstruido com email descartado. R1 FECHADO.
- Nuance de probe: __proto__ como chave via literal JS nao e own-key; via
  JSON.parse (HTTP real) e own-key e cai na regra :87 (descarta o evento
  inteiro - mais estrito que o contrato "descarta a prop"; aceito, ver nota).
- RESSALVA NOVA (testes do Backend, nao do validador): suite growth VERMELHA
  exit 1 - assert.deepStrictEqual compara props null-prototype (l.89) com
  objeto literal plain (tests/backend-growth-events.test.ts:67 etc).
  Comportamento do validador esta correto; Backend ajusta os asserts
  (ex.: {...event.props}). Ate la a suite nao esta verde neste arquivo.
- Veredito GT-SEC-01 mantido: APROVADO COM RESSALVAS (204-sempre CEO; R1
  fechado; GT-FE-07/E2E/CA-3 pendentes FE/QA; HTTP 61o/DNT-navegador na QA EV).
### B1-B3: ACEITE FINAL com ressalvas do §18
- Matriz publicada do DevOps (reports/devops.md 16:58) confere com meu probe
  independente 9/9 (ciclo 14): fresco PASS (checksum interno conferido no
  drill), adulterado FAIL checksum-diverge sem abrir servidor, malicioso com
  checksum recalculado FAIL allowlist, legado 21/12 PASS 4.480 linhas com
  aviso de integridade nao verificavel.
- Ressalvas vigentes: criptografia segue decisao CEO/Pedro; MEQE_REQUIRE_CHECKSUM
  virar padrao apos legados expirarem; checksum de migrate (B3 residual) e
  testes unitarios de db-dump-integrity pendentes dos donos.
## 21. Ciclo 16 (2026-12-24) - RE-HOMOLOGACAO R1: ACEITE FINAL do fix
- Probe completo pos-fix (tsx, executado pela Seguranca): nomes __proto__,
  constructor, toString, prototype, hasOwnProperty, valueOf -> null;
  JSON {"props":{"__proto__":{...}}} -> null (evento inteiro, linha 87);
  Object.prototype nao poluido (polluted=undefined); props Object.create(null)
  (getPrototypeOf=null); evento valido reconstruido sem email.
- Suite tests/backend-growth-events.test.ts reexecutada: 11/11 PASS exit 0
  (incl. 3 testes novos do fix: nomes rejeitados, chave perigosa sem poluicao,
  props sem prototipo - testes:111-131). Ressalva de suite do ciclo 15 RESOLVIDA.
- Veredito R1: ACEITO/FECHADO. GT-SEC-01 segue APROVADO COM RESSALVAS
  restantes: 204-sempre (decisao CEO), GT-FE-07 cliente + CA-3/E2E (FE/QA),
  probes HTTP EV-01..03 (QA pos-baseline).
- B1-B3: aceite do ciclo 15 mantido + evidencia residual conferida: DevOps
  commitou checksum/validacao (1ad85c4) e retestou isolado - drill PASS
  11 tab/12.033 linhas, adulterado FAIL checksum, injecao FAIL allowlist.
  Bate com meu probe independente 9/9. Aceite final mantido.
## 22. Ciclo 17 (2026-12-24) - RE-HOMOLOGACAO FINAL: GT-SEC-01 sem ressalva de suite; B1-B3 fechado
- Suite growth REEXECUTADA pela Seguranca: 11/11 PASS exit 0 (asserts
  normalizados pelo Backend). Probe R1 reexecutado: 6 nomes prototype -> null,
  valido ok, sem poluicao. Ressalva de suite do ciclo 15: RESOLVIDA.
- GT-SEC-01 veredito final: APROVADO. Ressalva unica restante e a decisao do
  CEO ("204 sempre" RF-1 sobre a matriz 400/403/413/429) - aceita, nao bloqueia.
  Pendencias fora do GT-BE-01: GT-FE-07 cliente + CA-3/E2E (FE/QA) e probes
  HTTP EV-01..03 do plano de abuso (QA pos-baseline).
- B1-B3 veredito final: ACEITE FECHADO com ressalvas de gestao. Matriz final
  do DevOps publicada (reports/devops.md 16:59, commit 1ad85c4) confere com
  meu probe independente 9/9: fresco PASS drill, adulterado FAIL
  checksum-diverge sem escrita, malicioso c/ checksum recalculado FAIL
  allowlist, legado conforme regra (aviso / MEQE_REQUIRE_CHECKSUM=1).
  Ressalvas nao bloqueantes: criptografia aguarda escolha A/B/C do CEO/Pedro
  (proposta em inbox/ceo/devops.md:26-28; dump segue plaintext ate decisao);
  MEQE_REQUIRE_CHECKSUM virar padrao apos legados; checksum de migrate e
  testes unitarios de dump-integrity como backlog dos donos.
## 23. Ciclo 18 (2026-12-24) - CA-3 EXECUTADO em runtime efemero (3105/54330, copia isolada)
Metodo: copia de .local-db -> pglite-server 54330 + dev-app 3105 (nunca :3000),
100 eventos validos (10 nomes x10, IPs rotativos) + 6 adversariais + oversize +
malformado + DNT + burst 70 mesmo IP; scan SQL nas linhas gravadas; limpeza
total (portas livres, copia removida, script temporario apagado).
Resultados:
- 100 validos -> 204 todos. Total gravado 104 (100 + 4 adversariais aceitos
  sanitizados: reservation_created c/ PII nas props, page_view /admin->other,
  checkout_submit invalido -> props vazias, page_view do probe literal).
- CA-3 PASS: varredura sobre as 104 linhas = 0 padroes UUID/@/10+ digitos e
  0 chaves proibidas (order_id/email/phone/ip/user_agent/seat/extra...).
  Paths gravados so templates (/, /reserva/:id, /sessao/:id/*, other).
- Adversariais neutralizados: nome __proto__/inventado, malformado e >1KB
  series -> 204 sem gravar. (Nota de metodo: __proto__ em props via literal JS
  do probe nao vira own-key no JSON; o caso JSON real e coberto pelo teste
  nomeado do Backend, linhas 119-122.)
- EV-DNT PASS: evento com header DNT=1 nao gravou (pwa_install ficou em 10).
- EV-RL ANOMALIA (BAIXO, fail-closed): burst de 70 do mesmo IP -> 0 gravados
  (esperado ate 60 pela quota 60/15min); soma de contadores RL = 178.
  Direcao segura (descartou a mais), mas diverge do desenho: Backend investiga
  identity/quota/store sob burst (hipoteses: quota consumida antes do body,
  comportamento do pool max=1/PGlite socket). Nao bloqueia CA-3 nem GT-SEC-01.
Veredito GT-SEC-01 final: APROVADO (sem ressalva de suite; ressalva 204 do CEO
aceita; anomalia EV-RL registrada como ressalva nao-bloqueante ao Backend).
## 24. Ciclo 19 (2026-12-24) - CA-3: janela QA conferida (fechada/DB limpo); veredito mantido
- QA baseline FINAL em reports/qa.md 17:01: janela 3102 FECHADA, .local-db-qa-e2e
  AUSENTE em disco (probe node: existsSync=false, porta 3102 livre) - a baseline
  encerra e limpa o DB dela por desenho, logo varredura pos-hoc no DB da QA e
  impossivel; cobertura GT-BE-01 dela foi via suite (81/81, incl. 11 growth).
- CA-3 executado na copia efemera propria (ciclo 18, §23) segue como evidencia
  de runtime: 104 linhas, padraoPII=0, chavesProibidas=0, DNT efetivo.
- Veredito CA-3: PASS. EV HTTP ao vivo (61o/DNT navegador) e a repeticao na
  janela 3102 ficam p/ a proxima abertura da QA (EV-01..03 do plano) como
  verificacao cruzada; anomalia EV-RL (ciclo 18) segue com o Backend.
- GT-SEC-01: aprovado sem ressalva de suite; ressalva 204-sempre = decisao CEO.
## 25. Ciclo 20 (2026-12-24) - Parecer token esqueci-senha (P1-2 Fatia 1) + CA-3 concluido
- CA-3/EV: execucao em runtime efemero proprio CONCLUIDA no ciclo 18 (§23):
  100 eventos GT-FE-07 + adversariais, scan PII 0/0 em 104 linhas, DNT efetivo,
  anomalia EV-RL registrada ao Backend. Veredito CA-3 PASS mantido; repeticao
  na janela QA segue como verificacao cruzada (janela fechada no ciclo 19).
- Parecer token publicado: company/security/RESET-TOKEN-PARECER.md -
  APROVADO COM CONDICOES RT-01..RT-12, destrava a Fatia 1 (fake) do Backend.
  Decisoes: fragment+POST body (nao query), handler enfileira/worker resolve
  (anti-oraculo + dummy), pedido sempre 200 generico, conclusao 400 generico
  unico, RL origem 5/15min + e-mail-HMAC 3/15min, reset 30min/verify 7d,
  sha256-at-rest, uso unico atomico em tx, fake proibido em producao.
- Envio real (Fatia 4) segue gated: provedor D1 do Fundador + aprovacao de
  producao desta Seguranca.
## 25b. Ciclo 21 (2026-12-24) - EV-RL diagnosticado: anomalia era bug do probe; quota exata
- Diagnostico em runtime efemero novo (copia isolada, 3105/54330, limpo ao fim):
  73 POSTs mesmo IP -> 60 page_view gravados; quota event_count=60 na janela.
  Comportamento CORRETO por desenho (descarta >60 com 204, decisao CEO).
- Causa do ciclo 18: no burst eu passei a TUPLA valids[0] (array) em vez do
  objeto {name,path,props}; o validador descartou como nao-objeto - servidor
  certo, probe errado. EV-RL FECHADO, sem acao ao Backend (cancelar item do ciclo 18).
- CA-3/EV completos: 100 eventos + adversariais + scan PII 0/0 (ciclo 18),
  DNT efetivo (ciclo 18), quota 60/15min exata (este ciclo).
- Token: parecer RT-01..RT-12 publicado no ciclo 20 destrava a Fatia 1 (fake);
  Backend ainda nao iniciou (sem cinema_auth_tokens em disco ate aqui).
## 26. Ciclo 22 (2026-12-24) - Parecer token vigente desde o ciclo 20; fix EV-RL homologado
- Premissa do tick ("falta o parecer") esta atrasada: RESET-TOKEN-PARECER.md
  publicado no ciclo 20 (87 linhas, RT-01..RT-12) destrava a Fatia 1 (fake).
  Em disco: sem cinema_auth_tokens/migration nova - Fatia 1 aguarda turno do Backend.
- EV-RL fix do Backend HOMOLOGADO: rota valida primeiro (route.ts:64) e chama
  storeGrowthEventWithQuota (route.ts:68) - tx unica upsert-quota -> rollback
  se >60 -> insert+purges juntos (lib/server/growth-events.ts:19-28).
  Suite reexecutada: 12/12 PASS incl. 'EV-RL burst 70 -> exatamente 60'.
  Resonance com meu diagnostico do ciclo 21 (60 exatos em runtime).
- CA-3 PASS (ciclo 18) e GT-SEC-01 sem ressalva de suite (ciclos 17/21) mantidos.
## 27. Ciclo 23 (2026-12-24) - HOMOLOGACAO Fatia 1 esqueci-senha (RT-01..12)
Veredito: APROVADO COM RESSALVAS BAIXAS (fake; envio real segue gated D1/Fatia 4).
Evidencia executada pela Seguranca: tests/backend-password-reset.test.ts 9/9 PASS
exit 0 (reexecucao propria) + leitura integral de migration 0011, auth-tokens
(shared/server), email.ts (fake), 3 rotas e RT-05 em accounts.ts:280,313.
Conformidade por condicao:
- RT-01 hash-at-rest sha256 UNIQUE + FK CASCADE + purpose CHECK (0011).
- RT-02 fragmento #t= no link (email.ts passwordResetLink), consumo so via POST body.
- RT-03 consumo atomico UPDATE...RETURNING em tx unica com lock do usuario,
  senha+used_at+revogacao+audit juntos (auth-tokens.ts completePasswordReset).
- RT-04 supersessao na emissao; RT-12 TTL reset 30min/verify 7d + purge >30d.
- RT-05 invalidacao cruzada tambem na troca logada e no reset assistido (accounts.ts:280,313).
- RT-06 reset revoga TODAS as sessoes; verify so marca selo.
- RT-07 pedido 200 generico unico pos-enqueue setImmediate, worker c/ dummy;
  conclusao 400 generico unico; politica/confirmacao SEM consumir antes da tx.
- RT-08 RL origem 5/15 + e-mail HMAC 3/15 (hmacRateLimitIdentity security.ts:69) + conclusao 5/15.
- RT-09 eventos minimos sem PII (tabela propria, user_id NULL em invalido).
- RT-10 fake fail-closed: adapter lanca 503 em production (email.ts).
- RT-11 politica 8-200 + confirmacao validadas na rota antes da tx.
Ressalvas (nao bloqueiam o fake):
- F1-1 BAIXO Backend: cinema_auth_token_events sem purge (acumula user_id/action
  para sempre; FK SET NULL anonimiza ao excluir conta). Purge >12m na emissao.
- F1-2 INFO: em producao c/ fake, worker emite+grava token antes do adapter
  lancar 503 (token valido nao enviado ate Fatia 3) - sem vazamento, so ruido.
- F1-3 INFO: cobertura E1-E7/E9 e por camada (servico+estrutura de rota, PGlite
  real); E2E HTTP com telas e da Fatia 2/QA, como no padrao GT-FE-07.
EV-RL: fix homologado por suite 12/12 (ciclo 22, teste burst nomeado em PGlite
com SQLs reais) + leitura da tx atomica; runtime HTTP pos-fix NAO reexecutado
nesta janela (portas efemeras 3105/54330 em contencao TIME_WAIT/listener
transitorio de outra sessao; dev-app encerrou apos Ready em 1 tentativa) -
repetir na janela da QA pos-baseline. Nao afirmo PASS de runtime pos-fix.
## 28. Ciclo 24 (2026-12-24) - Tick repetido: vereditos reconfirmados sem mudanca em disco
- Fatia 1 inalterada desde a homologacao do ciclo 23 (Backend ciclo 16 =
  fechamento formal, sem codigo novo; purge de eventos F1-1 ainda nao aplicado;
  telas Fatia 2 ainda inexistentes). Veredito do §27 permanece: APROVADO c/ ressalvas baixas.
- EV-RL encerrado (fix atomico homologado ciclo 22; anomalia original era do
  meu probe, ciclo 21). CA-3 PASS (ciclo 18). B1-B3 aceite fechado (ciclo 17).
- Gatilhos de re-homologacao: F1-1 do Backend; Fatia 2 (telas) do Frontend;
  repeticao EV cruzada na janela da QA (opcional, nao bloqueia).
## 29. Ciclo 25 (2026-12-24) - F1-1 aplicado e homologado; Fatia 1 limpa de ressalvas acionaveis
- Backend aplicou o purge F1-1: PURGE_OLD_AUTH_TOKEN_EVENTS_SQL apaga eventos
  com created_at < now()-12 months a cada emissao (auth-tokens.ts:6,24).
- Suite de reset reexecutada pela Seguranca: 9/9 PASS exit 0 apos o purge.
- F1-1 FECHADO. Restam so INFO: F1-2 (ruido fake-em-prod ate Fatia 3) e
  F1-3 (E2E HTTP com telas = Fatia 2/QA). Veredito Fatia 1 permanece
  APROVADO (ciclo 23) sem item acionavel aberto para Backend/Frontend alem disso.
- EV-RL encerrado dos dois lados; CA-3 PASS; repeticao EV cruzada na QA opcional.
## 30. Ciclo 26 (2026-12-24) - F1-2 endurecido e homologado; Fatia 1 so resta F1-3 (Fatia 2/QA)
- Worker resolve o adapter ANTES de emitir (auth-tokens.ts:41-46): em producao
  (fake proibido -> adapter null) faz dummy+return, zero token orfao gravado.
  Fecha a ressalva INFO F1-2 do ciclo 23.
- Suite de reset reexecutada pela Seguranca: 9/9 PASS exit 0 (inclui purge
  estendido 13m/1dia do F1-1).
- Fatia 1: APROVADO (RT-01..12) com ressalva unica restante F1-3 INFO -
  E2E HTTP com telas na Fatia 2 (Frontend) + QA. EV-RL homologado (ciclo 22);
  repeticao cruzada EV na janela QA opcional.
## 31. Ciclo 27 (2026-12-24) - Probe entropia/TTL (pendencia do CTO) + veredito Fatia 1 por item
Pendencia do CTO (reports/cto.md cad0036 addendum): "entropia/TTL em
lib/shared/auth-tokens.ts nao verificados" na revisao profunda auth/reset.
Probe executado pela Seguranca (tsx, 1000 amostras, exit 0):
- Entropia: randomBytes(32) node:crypto = 256 bits; 1000/1000 tokens unicos,
  todos 43 chars base64url [A-Za-z0-9_-], decodificam p/ 32 bytes, sem padding.
- Hash: sha256 hex 64 chars da string utf8 exata, deterministico, confere
  com createHash independente.
- TTL: PASSWORD_RESET_TTL_MS=1800000 (30min), EMAIL_VERIFY_TTL_MS=604800000
  (7d); authTokenTtlMs mapeia por finalidade. INFO: runtime fora do tipo TS
  qualquer string != password_reset cai no TTL de verify - chamadores server
  passam literais tipados, sem acao.
Veredito Fatia 1 por item (suite reexecutada ciclos 23/25/26 + probe deste ciclo):
- E1-E2/CA-1 anti-oraculo+generico: PASS (teste estrutura rotas).
- E4 supersessao+uso-unico (CA-2): PASS PGlite real.
- E6 finalidade cruzada (CA-2): PASS.
- E7/CA-3 conclusao tx (senha+sessoes revogadas+selo+invalidacao): PASS.
- E5 politica sem consumir: PASS por leitura+teste de conclusao (ordem na rota).
- E9 timing worker+dummy: PASS estrutural (RT-07).
- CA-11/RT-09 auditoria sem PII: PASS (schema sem coluna email/token/senha).
- RT-01/02/06 entropia/hash/TTL/fragmento: PASS probe deste ciclo.
- RT-08/10/12 RL numeros, fake fail-closed, purge 30d/12m: PASS (ciclos 23/25/26).
Fatia 1: APROVADO sem ressalva acionavel (restam INFO F1-3 E2E telas Fatia 2/QA;
envio real gated D1/Fatia 4). Pendencia entropia/TTL do CTO: FECHADA.
## 32. Ciclo 28 (2026-12-24) - HOMOLOGACAO Fatia 2 (telas): aprovado c/ ressalva BAIXA
Leitura integral: app/redefinir|recuperar-senha|verificar-email pages +
ResetPasswordForm/RecoveryRequestForm/VerifyEmailForm + link em AuthForm:88.
- RT-02 fragmento PASS: le #t=, guarda em memoria, replaceState limpa a URL
  (ResetPasswordForm:19-23, VerifyEmailForm:18-19); token so no POST body.
- Verify confirma 1x: guarda fired/useRef impede consumo duplo no mount.
- Reset: busy desabilita submit; politica 8-200+confirmacao espelhada antes
  do POST (servidor revalida sem consumir); autocomplete=new-password.
- Anti-oraculo nas telas PASS: Recuperar mostra GENERIC_MESSAGE identica
  qualquer resposta HTTP; invalido usa texto unico do contrato nas 2 telas;
  erro de rede e honesto e nao revela existencia de conta.
- Paginas token com robots noindex/nofollow (3/3).
- F2-1 BAIXO (FE): metadata referrer no-referrer ausente nas paginas de token
  (RT-02 defesa em profundidade). Risco residual baixo: fragmento nunca vai
  a Referer e a URL e limpa no mount; Referrer-Policy global strict-origin
  cobre same-origin. Correcao de 1 linha/pagina: metadata.referrer.
- INFO: token permanece em state apos sucesso ate navegar (memoria da pagina);
  F1-3 E2E HTTP com fake nas telas segue p/ QA na janela dela.
Veredito Fatia 2: APROVADO COM RESSALVA BAIXA (F2-1). Fatia 1 inalterada.
## 33. Ciclo 29 (2026-12-24) - F1-1 reconfirmado; ressalvas da Fatia 1 fechadas
- Leitura: PURGE_OLD_AUTH_TOKEN_EVENTS_SQL (auth-tokens.ts:6) roda na emissao
  (:24) - eventos >12 meses apagados, junto do purge de tokens >30d.
- Suite backend-password-reset reexecutada: 9/9 PASS exit 0 (inclui purge
  estendido 13m/1dia do ciclo 17 do Backend).
- Fatia 1: F1-1 FECHADO, F1-2 FECHADO (ciclo 26); unica nota restante e a INFO
  F1-3 (E2E HTTP das telas = Fatia 2/QA), fora do escopo da Fatia 1.
- Fatia 2 (homologada no ciclo 28): F2-1 referrer meta segue aberto no Frontend
  (conferido ausente nas 3 paginas de token nesta data).
## 34. Ciclo 30 (2026-12-24) - Fatia 2 re-check: F2-1 aberto; selo /conta nao exibido (F2-2)
- Probe entropia/TTL do CTO: resultado integral ja publicado no §31 (ciclo 27) -
  1000/1000 unicos, 43ch base64url/32B/256bits, sha256 confere, TTLs 30min/7d.
  Nada a republicar; pendencia do CTO fechada la.
- F2-1 (meta referrer no-referrer): segue AUSENTE em redefinir/verificar-email/
  recuperar-senha (grep nesta data) - ressalva BAIXA do §32 permanece aberta.
- F2-2 BAIXO (Frontend): email_verified_at e gravado no servidor (auth-tokens.ts:73,90)
  mas nenhuma tela/componente le o campo - selo "e-mail verificado" em /conta
  (escopo Fatia 2, P1-2 D5) ainda nao exibido. Sem risco de seguranca (login nao gateado).
- Fatia 2 demais itens homologados no §32 (fragmento, single-fire, generico, noindex).
## 35. Ciclo 31 (2026-12-24) - F2-1 FECHADO (referrer no-referrer nas 3 paginas de token)
- Grep de leitura: metadata.referrer='no-referrer' presente em app/redefinir,
  app/verificar-email e app/recuperar-senha (metadata das 3 paginas).
  Ressalva F2-1 encerrada; Fatia 2 segue APROVADA (ciclo 28) sem essa ressalva.
- Restantes: F2-2 BAIXO selo "e-mail verificado" nao exibido em /conta
  (grep emailVerified/email_verified_at em app+components = 0 hits; campo so
  existe no servidor, auth-tokens.ts:73,90) - com Frontend.
- F1-3 E2E HTTP telas+fake: com QA quando o fake legivel em dev estiver despachado.
## 36. Ciclo 32 (2026-12-24) - E2E HTTP Fatia 1/2 (API+fake) executado; F2-1 reconfirmado
Metodo: runtime efemero proprio (copia .local-db, pglite 54335 + dev-app 3109,
outbox fake isolado via MEQE_FAKE_EMAIL_OUTBOX na copia; janela 3102 da QA
aberta e NAO tocada). Fluxo real via HTTP, 11/11 PASS (exit 0, limpeza total):
cadastro 201+cookie -> me ok -> pedido de recuperacao com corpo/status
IDENTICOS p/ e-mail existente e inexistente -> link do outbox fake no
fragmento #t= (43ch, sem query) -> confirmacao errada 400 sem consumir ->
redefinir 200 -> reuso do token e token errado com o MESMO 400 generico ->
sessao antiga revogada (me=null) -> login senha antiga 401 / nova 200.
- F2-1 reconfirmado fechado: referrer no-referrer presente nas paginas de token.
- F1-3 parcialmente fechado: fluxo HTTP completo provado em runtime; restam
  telas no navegador (E2E browser da QA na janela dela) e repeticao EV cruzada.
- Fake legivel em dev conferido: outbox JSONL .local-db/fake-email-outbox.jsonl
  (email.ts:16-36) ou env MEQE_FAKE_EMAIL_OUTBOX; producao segue fail-closed.
## 37. Ciclo 33 (2026-12-24) - Pos-restart: F2-1 reconfirmado; F2-2 detalhado; cruzamento QA registrado
- F2-1: referrer no-referrer presente nas 3 paginas de token (grep nesta data) -
  FECHADO mantido (Frontend tambem reconferiu em 19:24 sem reedicao).
- F2-2 ABERTO (detalhe): o campo nem chega ao cliente - getUserFromCookieValue
  seleciona so id,email,name,phone,role (sem email_verified_at); nenhuma tela le
  o campo. Fechamento exige: Backend expor emailVerifiedAt no /me (ou DTO da conta)
  + Frontend exibir selo em /conta. BAIXA, sem risco (login nao gateado - D5).
  Linhas: 158:     `SELECT users.id, users.email, users.name, users.phone, users.role
- Cruzamento E2E com a QA (sem duplicar runtime): meu E2E HTTP API+fake 11/11
  PASS em efemero proprio 3109 (ciclo 32) e a prova de runtime existente. A QA
  (janela 3102 reaberta 19:23, hold 30min) registrou "fake nao localizado"
  procurando rota fake - nao ha rota: o token legivel esta no OUTBOX JSONL
  (.local-db/fake-email-outbox.jsonl ou MEQE_FAKE_EMAIL_OUTBOX, email.ts:16-36)
  do servidor dela, com resetUrl em claro so nesse canal dev. Browser E2E das
  telas por ela na janela dela = verificacao cruzada pendente, nao duplico aqui.
- EV-RL/Fatia1/CA-3: encerrados, nao reabertos (sem evidencia nova nesta data).
## 38. Ciclo 34 (2026-12-27) - F2-2 FECHADO (campo no /me + selo em /conta) homologado
- Backend: AccountUser.emailVerifiedAt (accounts.ts:26); SELECTs de conta leem
  email_verified_at (accounts.ts:105,160,194,272); mapper lib/shared/account-user.ts
  converte p/ ISO-8601 ou null (data invalida -> null), sem snake_case/segredos.
- Frontend: AccountPanel.tsx:243-247 exibe "✓ E-mail verificado" sse
  emailVerifiedAt, senao "E-mail nao verificado" (so os dados ja exibidos da propria conta).
- Evidencia executada: tests/backend-account-user.test.ts + backend-password-reset
  reexecutados pela Seguranca: 12/12 PASS exit 0 (incl. F2-2 /me camelCase e
  outbox fake dev E2E Fatia 2).
- F2-2 FECHADO. Cruzamento QA: janela INVERTIDA anunciada 25/12 08:36 (etapas
  primeiro, hold pos-steps); fechamento/resultados ainda nao publicados no
  relatorio dela ate esta verificacao - meu E2E ciclo 32 (11/11, efemero proprio)
  segue a prova de runtime; sem duplicar runtime aqui.
- EV-RL/Fatia 1/CA-3/GT-SEC-01: encerrados, nao reabertos.
## 39. Ciclo 35 (2026-12-27) - Tick repetido: F2-2 reconfirmado fechado; QA ainda nao fechou a janela invertida
- Re-grep em disco nesta data: emailVerifiedAt presente em accounts.ts (campo+SELECTs)
  e selo presente em AccountPanel.tsx - F2-2 homologado no ciclo 34 permanece FECHADO.
- Cruzamento E2E: relatorio da QA segue no anuncio 25/12 08:36 (janela invertida);
  "JANELA FECHADA" aparece so como promessa de proxima entrada - sem resultados
  de fase A publicados ate aqui. Meu E2E ciclo 32 (11/11 efemero proprio) vigente.
- Fatia 1/2, EV-RL, CA-3, GT-SEC-01: encerrados, sem evidencia nova para reabrir.
