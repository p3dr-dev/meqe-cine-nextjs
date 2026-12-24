# Parecer de Seguranca - Desenho do token esqueci-senha (P1-2 Fatia 1)
Revisor: Seguranca | Data: 2026-12-24 | Entradas: SPEC P1-2 SS14-15 (gate Fatia 1),
SPEC-S1 do Suporte, desenho proposto pelo Backend (inbox/ceo/backend.md 19:10),
padroes atuais accounts.ts/security.ts.
VEREDITO: APROVADO COM CONDICOES - destrava a FATIA 1 (fake). Envio real segue
gated no provedor D1 do Fundador + aprovacao de producao (Fatia 4, SS15). Nenhuma
condicao exige mudanca de produto; sao implementacao/verificacao.

## Respostas as 6 perguntas do Backend
1. Query vs fragment: FRAGMENT. Link .../redefinir#t=<token>: fragment nunca vai
   ao servidor/log/proxy/analytics/referrer. A pagina le do fragmento, limpa a URL
   (history.replaceState), e envia o token no CORPO do POST de conclusao (HTTPS).
   GET nunca consome nem muta (prefetch/scanner de e-mail e seguro); so o POST
   consome. Pagina e endpoints com Cache-Control: no-store; meta referrer
   no-referrer na tela de redefinicao (defesa em profundidade alem do padrao global).
2. Anti-oraculo de tempo (D2): o handler publico NAO faz lookup no caminho da
   resposta. Ele enfileira um job anonimo ("processar pedido de reset", e-mail
   normalizado) e responde generico. O worker resolve existencia, gera token e
   enfileira envio; no ramo inexistente, o worker gera bytes+hash dummy equivalentes
   (descarta) para igualar o custo. Fila/adapter sao da Fatia 3: ate la, o fake
   executa o mesmo desenho em processo (job imediato pos-resposta nao vale -
   manter a separacao handler/worker desde a Fatia 1).
3. Rate limit (numeros): por origem 5/15min (prefixo proprio, padrao
   enforceAuthRateLimit existente) no pedido E na conclusao, separadamente;
   por e-mail normalizado 3/15min (identidade = HMAC(RATE_LIMIT_SECRET,
   "reset-email:"+email) - nunca e-mail em claro na tabela de contadores).
   Excedeu -> MESMA resposta generica (sem 429 observavel no pedido publico).
   Conclusao: token errado nao consome nada alem do contador de origem.
4. Retencao (S3): reset expira em 30min (D3); verificacao de e-mail em 7 dias.
   Purge na criacao: apagar linhas com expires_at < now()-30d (usados,
   supersedidos e expirados juntos - so fica historico recente p/ forense).
   Auditoria: ver RT-09.
5. Status do pedido: 200 JSON generico unico p/ existente, inexistente,
   limitado e ate formato de e-mail invalido (a tela mostra sempre o texto
   generico de D2). Excecoes fora do oraculo: 403 origem (padrao existente) e
   400 corpo nao-JSON (parseJsonBody). Conclusao: token invalido/expirado/usado/
   finalidade errada -> 400 com UM texto generico ("Este link nao esta mais
   valido. Peça um novo."); senha fora da politica -> 400 de campo SEM consumir
   o token (ordem na tx: validar token+politica antes de gravar used_at).
6. Entropia/formato: randomBytes(32) base64url (43 chars, 256 bits) - APROVADO.
   Hash: SHA-256 hex do token-string exatamente como enviado (utf8), UNIQUE.
   Lookup por hash no indice (comparacao temporal nao se aplica a chave de DB).

## Condicoes nomeadas (todas obrigatorias na Fatia 1)
- RT-01 Armazenamento: tabela cinema_auth_tokens(user_id FK ON DELETE CASCADE,
  purpose CHECK IN ('password_reset','email_verify'), token_hash UNIQUE,
  expires_at, used_at/invalidated_at, created_at; indice (user_id,purpose,expires_at)).
  Token cru so existe no link do e-mail (fake: no canal de teste) - nunca em
  DB, log, metrica, erro, auditoria ou assunto de e-mail.
- RT-02 Transporte do token: fragment + POST body (pergunta 1); HTTPS obrigatorio
  em producao (gate Fatia 4); GET idempotente e sem mutacao.
- RT-03 Uso unico atomico: conclusao em UMA transacao com lock da linha do
  usuario; consumo via UPDATE ... WHERE hash AND used_at IS NULL AND
  invalidated_at IS NULL AND expires_at>now() RETURNING - um unico vencedor sob
  concorrencia; senha+used_at+revogacao+audit na mesma tx (ou nada aplica).
- RT-04 Substituicao: novo token da mesma finalidade invalida os irmaos nao
  usados (invalidated_at), nunca por deleted silencioso sem rastro de contagem.
- RT-05 Invalidacao cruzada: qualquer troca de senha (conclusao, troca logada,
  reset assistido da equipe) invalida todos os tokens nao usados do usuario.
- RT-06 Sessoes: conclusao de RESET revoga TODAS as sessoes (inclusive a atual
  no mesmo aparelho - D4); conclusao de VERIFY apenas marca o e-mail verificado,
  nao revoga nada.
- RT-07 Anti-enumeracao: pergunta 2 + texto/status unicos nas duas pontas;
  o 404 "Conta nao encontrada" do reset assistido NAO pode vazar nos endpoints
  publicos; erros genericos tambem em timing de conclusao (lookup por hash).
- RT-08 Rate limit: numeros da pergunta 3, contadores por HMAC (origem e
  e-mail), janelas fixas 15min no padrao atual, purge 24h existente.
- RT-09 Auditoria minima sem PII: registrar pedido-emitido, conclusao-ok e
  conclusao-invalida com user_id (quando houver) e contadores, SEM e-mail em
  claro no log de aplicacao, sem token/senha nunca. Se usar cinema_account_audit,
  vale a linha S3 (snapshot some/pseudonimiza em 24m) - preferir evento proprio
  minimo (user_id, action, created_at) sem snapshot de e-mail.
- RT-10 Fake seguro: adapter fake so fora de producao (padrao fail-closed:
  adapter fake em NODE_ENV=production -> 503), token do fake so no canal de
  teste local (outbox dev), nunca em log de producao nem em resposta HTTP.
- RT-11 Senha nova: politica vigente 8-200 sem afrouxar (D4); confirmacao no
  cliente e no servidor; campos com autocomplete=new-password (Frontend.
- RT-12 Retencao/expiracao: reset 30min, verify 7d, purge >30d apos expirar na
  criacao; token apos usado/expirado = como inexistente em qualquer endpoint.

## Fora deste parecer (nao destrava)
Envio real/adapter de provedor e templates (Fatia 3/4, gate D1 do Fundador),
token por SMS/codigo digitavel (fora da v1 - D9; se um dia entrar, novo parecer),
login social e troca do e-mail da conta (fora de escopo S1/P1-2).
Assinatura: Seguranca libera a Fatia 1 com fake sob RT-01..RT-12 e homologa
os cenarios E1-E7/E9 + CA-1..CA-3/CA-11 na entrega do Backend.
