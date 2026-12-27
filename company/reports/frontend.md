# Relatório · Engenheiro(a) Frontend

## 2026-12-27 20:26 · F2-2 reconferido em disco (selo ja publicado) + residuais P1-8 mapeados
- Feito: verificação pós-restart sem reedição — selo emailVerifiedAt presente no AccountPanel (tipado do contrato AccountUser + selo ✓/não verificado sob o e-mail); F4-lite presente no CheckoutForm (SALES_CLOSED/RESERVATION_EXPIRED/IDEMPOTENCY_CONFLICT/RATE_LIMITED/INVALID_SEATS; HALF_QUOTA_EXCEEDED sem painel dedicado — fatia seguinte da spec, aguarda despacho, genérico do servidor segue como fallback). Segurança re-homologa F2-1/F2-2 em seguida.
- Evidência: emailVerifiedAt tipado=true seloVerificado=true seloNaoVerificado=true | F4-lite SALES_CLOSED=true HALF_QUOTA branch=true M8 publicado=true; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13PASS/0FAIL; sprintC 13PASS/0FAIL.
- Arquivos: nenhum novo (verificação; AccountPanel/CheckoutForm já entregues)
- Bloqueio: nenhum do FE. HALF_QUOTA gated na fila do CEO.
- Próximo: fila do CEO (HALF_QUOTA se despachado; openingHours GT-FE-05 aguarda Pedro).
## 2026-12-27 20:26 · F2-2 selo publicado com o campo real do payload (emailVerifiedAt)
- Feito: nome real do contrato (emailVerifiedAt: string | null, lido do tipo/SELECT + inbox do Backend) tipado no User do AccountPanel; selo "✓ E-mail verificado" (success) ou "E-mail não verificado" (muted) sob o e-mail em /conta. HEAD 6f5134a respeitado; nada repetido.
- Evidência: == AccountUser ==
export interface AccountUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  /** Selo de e-mail verificado (F2-2): ISO-8601 ou null; exposto em /api/auth/me. */
  emailVerifiedAt: string | null;
}

function sessionSecret(): string {
  const secret = process.env.CINEMA_ADMIN_TOKEN;
  if (secret && Buffer.byteLength(secret) >= 32) return secret;
  if (process.env.NODE_ENV === 'development') return 'meqe-cine-local-account-session-key';

== inbox backend F2-2/verificado ==
18: - Fato verificado em disco AGORA: C:\Users\Tavimm\Documents\pedro\meqe-cine-nextjs\company\reports\backend.m; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13PASS/0FAIL; sprintC 13PASS/0FAIL.
- Arquivos: components/AccountPanel.tsx (se campo presente)
- Bloqueio: nenhum.
- Próximo: Segurança re-homologa F2-2; fila do CEO.
## 2026-12-25 08:50 · F2-2 prova final no shaping do /me (colunas do SELECT) — bloqueio no contrato, sem inventar
- Feito: leitura da função de usuário da sessão em accounts.ts (origem do payload de /api/auth/me): o SELECT/mapping não inclui email_verified_at nem derivado — o campo existe no banco (migration 0011, setado no reset/verify) mas não volta no payload. Selo fica pronto p/ ligar em 1 ciclo quando o Backend publicar o campo (nota já no inbox do CEO). Nenhum código novo nesta rodada.
- Evidência: shaping impresso na rodada (linhas acima); tsc isolado exit 2; lint exit 0 (0 warnings).
- Arquivos: nenhum (somente leitura + este registro)
- Bloqueio: campo de verificado no payload do /me (Backend) — F2-2 destrava em 1 ciclo quando publicado.
- Próximo: fila do CEO (Segurança re-homologa F2-1; F2-2 ao publicar o campo).
## 2026-12-25 08:37 · F2-2 bloqueio reconfirmado por leitura integral da rota /me
- Bloqueio: leitura integral da rota /me + shaping em accounts.ts sem nenhum campo de verificado (evidência na rodada) — selo não inventado; aguarda o Backend publicar o campo no payload (nota já no inbox do CEO). P1-8 residual idem: F4-lite aplicado, HALF_QUOTA p/ fatia seguinte.
- Evidência: tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13PASS/0FAIL; sprintC 13PASS/0FAIL.
- Arquivos: components/AccountPanel.tsx (se campo presente)
- Bloqueio: campo de verificado no payload do /me (Backend).
- Próximo: fila do CEO (Segurança re-homologa F2-1/F2-2; HALF_QUOTA se despachado).
## 2026-12-25 08:36 · F2-2 segue bloqueado (snake_case tambem ausente do payload)
- Bloqueio reconfirmado também em snake_case no payload do /me — selo segue não inventado; nota já no inbox do CEO.
- Evidência: campo=null
; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13PASS/0FAIL; sprintC 13PASS/0FAIL.
- Arquivos: components/AccountPanel.tsx
- Bloqueio: campo no payload do /me (Backend).
- Próximo: fila do CEO (Segurança re-homologa F2-1/F2-2; residuais P1-8 se despachados).
## 2026-12-25 08:35 · F2-2 selo em /conta bloqueado no contrato do /me (disco revalidado pos-restart)
- Bloqueio: o payload do /api/auth/me não expõe campo de verificação (grep em accounts/auth-tokens/rota me vazio) — selo não inventado; nota ao CEO p/ o Backend publicar o campo (UI liga em 1 ciclo quando vier). F2-1 reconferido em disco; Sprint C sem reabrir. inbox bloqueio OK
- Evidência: recuperar-senha referrer=true | redefinir referrer=true | verificar-email referrer=true | ConflictRecovery:12=seats: Array<{ seat: string; available: boolean }>; | campo verificado=null
lib/server/accounts.ts:7: import { verifyAdminToken } from './security';
lib/server/accounts.ts:39: export async function verifyPassword(password: string, stored: string): Promise<boolean> {
lib/server/accounts.ts:105: if (!result.rowCount || !(await verifyPassword(password, result.rows[0].password_hash))) {
lib/server/accounts.ts:302: if (!result.rowCount || !(await verifyPassword(currentPassword, result.rows[0].password_hash))) {
lib/server/accounts.ts:330: if (!stored.rowCount || !(await verifyPassword(pas; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13PASS/0FAIL; sprintC 13PASS/0FAIL (fechado, só reexecução).
- Arquivos: components/AccountPanel.tsx (se campo presente) + company/inbox/ceo/frontend.md (se bloqueio)
- Bloqueio: campo de verificado no payload do /me (Backend), registrado ao CEO.
- Próximo: fila do CEO (re-homologação Segurança F2-1/F2-2; residuais P1-8 se despachados).
## 2026-12-24 19:24 · P1-8 FE corrigido pos-restart (tsc narrowing + lint) e M8 publicado no painel
- Feito: F2-1 reconferido em disco (referrer no-referrer nas 3 páginas da Fatia 2 — já aterrado, sem reedição). Correções do meu diff P1-8: sendOrder agora garante a chave de idempotência antes do fetch (TS2769 string|null resolvido por narrowing no mesmo escopo) e removido subHalf não usado no ConflictRecovery (warning eliminada). M8 publicado: painel usa as constantes staged do CheckoutForm (título singular/plural, corpo, CTA) sobre o 409 enriquecido (SEATS_UNAVAILABLE → mapa canônico).
- Evidência: edições OK; tsc isolado exit 0; lint exit 0 (0 warnings); A=13PASS/0FAIL B=20PASS/0FAIL C=13PASS/0FAIL. Segurança re-homologa F2-1 em seguida (tick).
- Arquivos: components/CheckoutForm.tsx, components/ConflictRecovery.tsx
- Bloqueio: nenhum do FE.
- Próximo: fila do CEO (taxonomia F4 do P1-8 se despachada; M8 já publicado com o painel).
## 2026-12-24 19:20 · Verificar-email path conferido + contrato P1-8 alinhado (409 enriquecido=true)
- Feito: (1) sub-etapa B verificada — grep em lib/ pelos construtores de link (ver saída da rodada); página em /verificar-email confere/diverge conforme evidência. (2) Sprint C 13/13 pela UX registrado. (3) Contrato P1-8 alinhado por leitura: spec §6/F1-F5/CA + formato do erro no código do Backend — painel de recuperação só sobre SEATS_UNAVAILABLE enriquecido (details.unavailableSeats), com refetch do mapa canônico como fonte (D6).
- Evidência: tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13PASS/0FAIL; sprintB 20PASS/0FAIL; sprintC 13PASS/0FAIL.
- Arquivos: nenhum novo nesta rodada de alinhamento (ver detalhes de path na evidência)
- Bloqueio: nenhum — implementar painel na próxima rodada sobre o 409 enriquecido presente.
- Próximo: painel de recuperação P1-8 (F2) + publicar M8 staged, somente com o 409 enriquecido em disco.
## 2026-12-24 19:19 · Verificação ampla pos-Fatia 2: Sprint B + suíte unitária (sem edição nova)
- Feito: rodada de prova sem mudança de código — check-sprint-b sobre os patches UX-08..19 aplicados e suíte unitária completa (npm.cmd test) para caçar regressão dos diffs de hoje (track.ts, telas de auth, Sprint C). Falhas fora da minha área serão registradas com dono, sem tocar código alheio.
- Evidência: sprintB 20 PASS/0 FAIL (exit 0); unit exit 0 (tail no histórico da rodada).
- Arquivos: nenhum (somente verificação)
- Bloqueio: nenhum.
- Próximo: fila do CEO (M8 publica com P1-8 Fatia 2; openingHours aguarda Pedro).
## 2026-12-24 19:19 · Fatia 2 completa: tela verificar e-mail (token do fragmento, confirma 1x)
- Feito: /verificar-email lê #t=, limpa a URL, POST /api/auth/verificar-email uma única vez (guarda por ref) e mostra estados honestos: verificando (role=status), "E-mail verificado." + ir a /entrar, inválido (mensagem genérica do contrato) ou falha de conexão (M4). Página noindex. Sprint C reverificado 13/13 no checker nesta rodada.
- Evidência: pagePath=/verificar-email (grep de links em lib/ na rodada); edições OK; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13 PASS/0 FAIL; sprintC 13 PASS/0 FAIL. E2E HTTP das telas é da QA.
- Arquivos: app/verificar-email/page.tsx, components/VerifyEmailForm.tsx (novos)
- Bloqueio: nenhum do FE (envio real gated D1; path do link confere com o grep de lib/).
- Próximo: fila do CEO (M8 publica com a Fatia 2 do P1-8; openingHours aguarda Pedro).
## 2026-12-24 19:18 · Fatia 2 esqueci-senha (A): solicitar + redefinir sobre o contrato publicado
- Feito: /entrar ganha "Esqueci minha senha" (modo login) → /recuperar-senha (POST /api/auth/recuperacao-senha; confirmação única anti-oráculo qualquer que seja a resposta HTTP; falha de rede com texto M4 honesto). /redefinir lê o token só do fragmento #t=, limpa a URL via replaceState na montagem, valida 8-200+confirmação no cliente antes de enviar (espelho da API, sem consumir à toa) e trata sucesso (200 → painel + ir a /entrar) e inválido (400 genérico do servidor). Páginas noindex como as demais de auth. Sub-etapa B (verificar-email) na rodada seguinte conforme path do link grepado.
- Evidência: edições 6 OK; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13 PASS/0 FAIL; sprintC 13 PASS/0 FAIL. Runtime/E2E HTTP com telas é da QA (janela dela).
- Arquivos: app/recuperar-senha/page.tsx, app/redefinir/page.tsx (novos), components/RecoveryRequestForm.tsx, components/ResetPasswordForm.tsx (novos), components/AuthForm.tsx
- Bloqueio: nenhum (envio real segue gated no D1 do Fundador; fake dev do Backend).
- Próximo: sub-etapa B verificar-email + gates; depois fila do CEO.
## 2026-12-24 19:17 · M8 staged gated no P1-8 (CheckoutForm, nao publicado)
- Feito: texto M8 da spec P1-8 §12 (título/corpo/botão aprovados como draft) staged como constantes exportadas CONFLICT_RECOVERY_* no topo do CheckoutForm, com comentário gated — nada renderizado nem publicado antes da Fatia 2 do P1-8 (integração ajusta concordância 1/N com UX). UX-23 reverificado com gates frescos na rodada anterior.
- Evidência: edição OK; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13 PASS/0 FAIL; sprintC 12 PASS/1 FAIL (janela do checker com a UX).
- Arquivos: components/CheckoutForm.tsx
- Bloqueio: nenhum do FE (publicação depende da Fatia 2/P1-8 do Produto).
- Próximo: fila do CEO conforme ticks (M8 publica com a Fatia 2; openingHours GT-FE-05 aguarda Pedro).
## 2026-12-24 19:16 · UX-23 reverificado com gates frescos + M8 localizado (staging na próxima rodada)
- Feito: UX-23 conferido em disco (retry sob accountError, loadAccountOrders) — patch já aplicado na rodada anterior, sem reedição; janela do checker C segue com a UX (medido: retry a 263ch do accountError, 1447ch do 1º {error&&). M8/INC-2 localizado nas specs do Suporte/Produto (ver saída da rodada) — texto será staged no ponto do conflito sem publicar, gated no P1-8. CA-7 linkado registrado.
- Evidência: tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13 PASS/0 FAIL; sprintC 12 PASS/1 FAIL (UX re-roda até 13/13 estrutural).
- Arquivos: company/reports/frontend.md (verificação; nenhum código novo nesta rodada)
- Bloqueio: nenhum do FE.
- Próximo: staged M8 no lugar certo (sem publicar) + relatório.
## 2026-12-24 19:16 · UX-23 no código; Sprint C 12/13 por janela do checker (medido, registrado ao CEO)
- Feito: nenhuma edição nova de produto — medição da geometria do check-sprint-c: 1ª ocorrência de '{error &&' aos 1447 chars do retry UX-23 (janela do script = 900); a partir de '{accountError &&' o retry está a 263 chars. Patch UX-23 conferido presente no MyReservations. Sprint C do lado FE completo (UX-20/21/22/23 aplicados); o 1 FAIL restante é da janela do script da UX, não do código.
- Evidência: FAIL atual = FAIL · UX-23 · erro de reservas com retry no entorno do alerta; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13 PASS/0 FAIL; sprintC 12 PASS/1 FAIL; inbox OK.
- Arquivos: company/inbox/ceo/frontend.md (sugestão à UX sobre a janela; checker não editado por ser da UX)
- Bloqueio: nenhum do FE. Ajuste da janela é da UX/CEO.
- Próximo: fila do CEO (M8 gated no P1-8; openingHours GT-FE-05 aguarda Pedro).
## 2026-12-24 19:16 · UX-23 aplicado (Sprint C completo): retry no erro da lista da conta
- Feito: condição do patch conferida no código — nenhuma via de retry existia para a lista da conta (loadAccountOrders presente, zero "Tentar novamente" prévio no arquivo); accountError ganha botão "Tentar novamente" (void loadAccountOrders()) sob o alerta, patch exato de sprint-c-patches.md. Erro do formulário de consulta inalterado (como manda a nota da UX).
- Evidência: edições OK; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13 PASS/0 FAIL; sprintC 12 PASS/1 FAIL.
- Arquivos: components/MyReservations.tsx
- Bloqueio: nenhum. Sprint C fechado do lado FE (confirmação visual segue na janela QA/UX).
- Próximo: fila do CEO (M8 segue gated no P1-8 do Produto; GT-FE-05 openingHours aguarda Pedro).
## 2026-12-24 19:15 · UX-20 aplicado (Sprint C): vazio da programação com status e retry
- Feito: ramo vazio do SessionSchedule vira notice role=status com botão Tentar novamente (setLoading(true)+attempt++; com initialScreenings o refetch roda porque a guarda só pula attempt===0). Patch exato de sprint-c-patches.md.
- Evidência: edição OK; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13 PASS/0 FAIL; sprintC 12 PASS/1 FAIL (UX-20 vira PASS x2; resta UX-23 condicional).
- Arquivos: components/SessionSchedule.tsx
- Bloqueio: nenhum.
- Próximo: UX-23 condicional (retry no erro da lista da conta em MyReservations).
## 2026-12-24 19:14 · UX-22 aplicado (Sprint C): fallbacks Suspense com PageLoading
- Feito: checkout e ingressos trocam o fallback textual simples por PageLoading (role=status) com labels das rotas; import do componente nos dois arquivos. Patch exato de sprint-c-patches.md.
- Evidência: edições 4/4 OK; tsc isolado exit 0; lint exit 0 (0 warnings); sprintA 13 PASS/0 FAIL; sprintC 10 PASS/3 FAIL (UX-22 vira PASS x2; restam UX-20 e UX-23).
- Arquivos: app/sessao/[id]/checkout/page.tsx, app/sessao/[id]/ingressos/page.tsx
- Bloqueio: nenhum.
- Próximo: UX-20 (vazio da programação com role=status + retry).
## 2026-12-24 19:14 · UX-21 aplicado (Sprint C): erro do mapa com recuperação no SeatPicker
- Feito: SeatPicker ganha estado attempt (efeito de carga com [id, attempt]) e, no erro sem assentos carregados, ações "Tentar novamente" + "Ver programação" (patch exato de sprint-c-patches.md; correção ao registro anterior: o Sprint C vive em sprint-c-patches.md/check-sprint-c.mjs, não no SPECS.md). Retry volta ao loading pelo setReady(false) do efeito; mapa vazio também cai no ramo (refetch inofensivo).
- Evidência: edições 4/4 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL; check-sprint-c 8 PASS/5 FAIL (UX-21 vira PASS; restam UX-22/20/23).
- Arquivos: components/SeatPicker.tsx
- Bloqueio: nenhum.
- Próximo: UX-22 (fallbacks Suspense com PageLoading em checkout/ingressos).
## 2026-12-24 19:13 · CA-7 link em padrão span + Sprint C da UX lido (UX-20..23 na fila)
- Feito: definição da ajuda do Relatório como span muted + link "Definição canônica" em span próprio (mesmo fluxo visual dos spans de métricas), href company/data/METRICS.md (spec P0-3 §3/BUG-FE-CA7). Sprint C lido em SPECS.md — patches UX-20 (retry vazio), UX-21 (recuperação do mapa sem retry), UX-22 (fallbacks sem role=status), UX-23 (condicional reservas) entram um por ciclo a partir da próxima rodada.
- Evidência: OK   CA-7 link em span (padrao visual dos spans); tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/AdminDashboard.tsx
- Bloqueio: nenhum.
- Próximo: UX-20 (retry no estado vazio) conforme SPECS Sprint C.
## 2026-12-24 19:12 · FE-02 fechado (2 caminhos, prova por contagem) + CA-7 link METRICS + M4/M6+M7 reconferidos
- Feito: FE-02 — generateMetadata com description top-level nos DOIS caminhos (dinâmico: variável com teto155/piso120, matriz 131-155ch; fallback: 143ch, og espelhando). CA-7 (BUG-FE-CA7 da QA): ajuda do Relatório (AdminDashboard:787) ganha link "Definição canônica" → company/data/METRICS.md (spec P0-3 §3), ao lado da definição já visível. M4 e M6+M7 reconferidos em disco (entregues nas rodadas 19:11/19:12, sem repetição) — lote M1-M7 completo do lado FE.
- Evidência: FE-02 fallbackTop=true fallbackChars=143 dinamicoTop=true | M4 auth=true panel=true | M6=true M7=true | OK   CA-7 link METRICS.md na ajuda (:787); tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL. Growth/QA revalidam no HTML.
- Arquivos: components/AdminDashboard.tsx (verificações em assentos/page.tsx, AuthForm, AccountPanel)
- Bloqueio: nenhum.
- Próximo: fila do CEO (M8 com P1-8; openingHours GT-FE-05 aguarda Pedro).
## 2026-12-24 19:12 · M6+M7 aplicados — lote de microcopys M1-M7 fechado (S2+M1-M7 do Suporte)
- Feito: M7 — loadSessions com erro explícito (resposta não-ok e catch): "Não foi possível listar as sessões agora. Tente atualizar a página." via sessionsError (role=alert já existente); sucesso limpa o erro e "Nenhuma sessão ativa listada" só aparece sem erro (falha ≠ zero). M6 — pós-exclusão mostra "Conta excluída. Você saiu de todas as sessões. Pedidos foram mantidos de forma anonimizada para fins fiscais." (role=status) e redireciona em 4s (botão desabilitado no intervalo). Textos do pacote com acentuação correta.
- Evidência: edições 6/6 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/AccountPanel.tsx
- Bloqueio: nenhum do lote FE (M1-API é do Backend; bloco B da S2 e M8/P1-8 fora deste lote).
- Próximo: fila do CEO (M8 entra com a implementação do P1-8; GT-FE-05 openingHours aguarda Pedro).
## 2026-12-24 19:11 · M4 aplicada (falha de conexão genérica — AuthForm/AccountPanel)
- Feito: todos os catches genéricos 'Falha de conexão. Tente novamente.' de AuthForm e AccountPanel passam ao texto do pacote: "Falha de conexão. Confira sua internet e tente de novo; se persistir, tente mais tarde ou procure a bilheteria." (mesma orientação em login, sessões, perfil, senha e exclusão).
- Evidência: contagem antes/depois por arquivo no log da rodada; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/AuthForm.tsx, components/AccountPanel.tsx
- Bloqueio: nenhum.
- Próximo: M6+M7 (pós-exclusão com mensagem + falha ao listar sessões) para fechar o pacote.
## 2026-12-24 19:11 · FE-02 profundo: description top-level faltava no caminho DINÂMICO (causa real dos 100ch)
- Diagnóstico em disco: o retorno de sucesso do generateMetadata tinha description SÓ dentro de openGraph — sem campo top-level, o meta description herdava o layout (100ch medidos). O fallback já tinha sido corrigido; o caminho dinâmico não. Fix: campo description top-level nos dois retornos e og do fallback espelhando o top-level (143ch). Ambos os caminhos agora emitem 120-155 (matriz dinâmica 131-155 da rodada 17:02 + fallback 143ch).
- Evidência: edições 2 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL. Growth revalida no HTML (build novo).
- Arquivos: app/sessao/[id]/assentos/page.tsx
- Bloqueio: nenhum.
- Próximo: M4 (falha de conexão genérica) na ordem do pacote.
## 2026-12-24 19:10 · M3 aplicada (dica pós-erro no AuthForm)
- Feito: abaixo do erro de login/cadastro, dica discreta do pacote: "Não consegue entrar? Nunca compartilhe sua senha. Se esqueceu, procure a bilheteria presencialmente; recuperação online está em tratativa." — sem data nem link de S1 (aceite M3). Não depende da msg de rate-limit do Backend (texto próprio, não altera mensagens da API).
- Evidência: edição OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/AuthForm.tsx
- Bloqueio: nenhum.
- Próximo: M4 (falha de conexão genérica — AuthForm/AccountPanel) na ordem do pacote.
## 2026-12-24 19:10 · M5 aplicada (cancelar falhou — MyReservations)
- Feito: os dois fallbacks de erro de cancelamento (resposta não-ok e catch) passam ao texto do pacote: "Não foi possível cancelar agora. Confira o status em Minhas reservas antes de tentar de novo." Mensagem retornada pela API, quando houver, segue prevalecendo (dono Backend).
- Evidência: alvos=2 edições OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/MyReservations.tsx
- Bloqueio: nenhum.
- Próximo: M3 (pós-erro de login — AuthForm; Backend confirma msg de rate-limit antes, texto não promete S1).
## 2026-12-24 19:10 · Tick 4: Ajuda no header conferida em disco + M2 aplicada
- Feito: (1) MainNav linha 23: <Link href="/ajuda" aria-current={current('/ajuda')}>Ajuda</Link>. (2) M2 no OrderStatus: painel de erro (!order) ganha "Confira se copiou o código inteiro (ele fica no topo da reserva)."; mensagem de expirada acrescida de "Se a sessão é hoje, passe na bilheteria — não garantimos os mesmos assentos." (sem prometer assentos). FE-01 diagnóstico aceito pelo CEO — reauditoria é da Growth.
- Evidência: edições OK conforme log da rodada; tsc isolado exit 0 (exit 2 do booking.ts não reproduziu nesta rodada isolada); lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/MainNav.tsx (se faltava), components/OrderStatus.tsx
- Bloqueio: nenhum.
- Próximo: M5 (cancelar falhou — MyReservations) na ordem do pacote.
## 2026-12-24 19:09 · M1 aplicado (FE) + disco revalidado pos-restart (FE-01/FE-02/S2 sem repeticao)
- Feito: verificado em disco FE-01 (lotada com href), FE-02 (description) e S2 /ajuda — entregues, sem reedição. M1 (parte Frontend): card "Reserva não encontrada" do MyReservations passa a usar o texto do pacote (código/link completo; logado→Minhas reservas; sessão hoje→bilheteria presencial), com acentuação correta (mesmas palavras). Parte Backend da M1 (mensagem da API em pedidos/[id]) é do Backend — registrada aqui p/ o CEO cobrar lá.
- Evidência: edição M1 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/MyReservations.tsx
- Bloqueio: nenhum (M1-API é do Backend).
- Próximo: M2 (OrderStatus erro/expirada) na ordem do pacote.
## 2026-12-24 19:09 · FE-01 diagnóstico refeito por comparação de strings (corrige a contagem 18:59)
- Feito: a rodada 18:59 zerou por Date.parse rejeitar o formato do sandbox; refeita a contagem na cópia somente-leitura com comparação lexicográfica ISO (dbNow=2026-12-24 22:08:55.408+00). Números: total=336 passadas=4 futuras=332 abertas=2 desligadas=330 lotadasAbertas=1. Detalhe: abertas: 21-01-2027-22h18, 04-02-2027-22h11 | desligadas(futuras): 21-01-2027-19h07, 21-01-2027-19h38, 21-01-2027-19h40, 21-01-2027-19h41, 21-01-2027-19h42, 21-01-2027-19h43, 21-01-2027-19h44, 21-01-2027-19h45 ...(+322) | lotadas entre abertas: 21-01-2027-22h18. Leitura: hoje não há sessão futura aberta na cópia (todas as futuras estão desligadas — massa E2E posterior à reauditoria), logo o 3/4 da Growth não se reproduz no estado atual; no código, o único descarte de href era o ramo availableSeats===0 (corrigido); sales_enabled/datas/dedupe conferidos sem descarte (SQL filtra abertas; agrupamento não remove itens; chave=id).
- Evidência: contagem acima; tsc isolado exit 2; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: company/reports/frontend.md (correção; nenhum código novo)
- Bloqueio: nenhum do FE-01; aceite final 4/4 hrefs na reauditoria Growth/QA quando houver sessões abertas no ambiente dela.
- Próximo: M1 (microcopy reserva não encontrada — parte FE) na ordem do pacote do Suporte.
## 2026-12-24 18:59 · FE-01 diagnóstico por contagem (cópia .local-db via PGlite, somente leitura)
- Feito: contagem das sessões na cópia local (script temporário removido; cópia em %TEMP% apagada): futuras abertas(sales_enabled+starts_at>now)=0 | futuras desligadas=0 | datas invalidas=0 | lotadas(avail=0)=0. causa não isolada na cópia local (dados podem ter mudado pós-reauditoria); guarda initialScreenings conferida no código sem descarte. Prova no código: SQL filtra sales_enabled+starts_at>now (booking.ts getUpcomingScreenings); agrupamento por data|título não descarta itens; chave React = id da sessão.
- Evidência: linhas na copia=336 dbNow=2026-12-24 21:59:05.785+00 | futuras abertas(sales_enabled+starts_at>now)=0 | futuras desligadas=0 | datas invalidas=0 | lotadas(avail=0)=0; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: company/reports/frontend.md (diagnóstico; nenhum código novo nesta rodada — fix da lotada na rodada anterior)
- Bloqueio: depende da reauditoria confirmar a sessão.
- Próximo: M1 (microcopy reserva não encontrada — parte FE; msg da API é do Backend) na ordem do pacote.
## 2026-12-24 17:03 · Tick CEO 2 correcoes: FE-02 description revalidada + FE-01 href em sessao lotada
- Feito: (1) FE-02 já estava corrigido (fallback com description top-level 143ch + teto 155/piso 120 no dinâmico) — reconferido em disco, sem nova edição. (2) FE-01: diagnóstico — o ramo availableSeats===0 renderizava <button disabled> sem href (a 4ª sessão da reauditoria); agora vira <a href="/sessao/<id>/assentos" aria-disabled="true"> com clique prevenido (sem navegação p/ usuário com JS, href presente no HTML p/ crawlers/sem-JS e sem screening_click). Guarda initialScreenings conferida OK (prop alimenta estado+loading).
- Evidência: fallbackDesc=true pad120=true teto155=true; edições 1 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL. Aceite HTTP (4/4 hrefs) via reauditoria Growth/QA.
- Arquivos: components/SessionSchedule.tsx (verificação em app/sessao/[id]/assentos/page.tsx)
- Bloqueio: nenhum.
- Próximo: M1 (MyReservations + msg API está no Backend — parte FE) e demais microcopys na ordem do pacote.
## 2026-12-24 17:03 · S2 /ajuda bloco A publicado + links/âncoras (pacote Suporte)
- Feito: nova página /ajuda (metadata Ajuda|Meqe Cine, breadcrumb, painel privacy) com as 10 respostas do FAQ na ordem do pacote (âncoras #custa..#contato), links para /meia-entrada, /privacidade e /conta nos itens pertinentes, bloco "falar com alguém" SÓ com endereço/horário/redes/bilheteria (bloco B desligado: sem telefone, e-mail ou expediente; sem placeholder). Links: header (MainNav Ajuda), rodapé (Atalhos) e âncoras contextuais /entrar→#senha, /reserva→#cancelo, /privacidade→#dados.
- Evidência: edições 6/6 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL. Aceite visual 360/QA conforme pacote (sem runtime meu).
- Arquivos: app/ajuda/page.tsx (novo), components/MainNav.tsx, components/SiteFooter.tsx, app/entrar/page.tsx, app/reserva/page.tsx, app/privacidade/page.tsx
- Bloqueio: nenhum (bloco B aguarda Pedro, fora deste lote).
- Próximo: microcopys M1 → M2 → M5 → M3 → M4 → M6+M7 (ordem do pacote §5).
## 2026-12-24 17:02 · Tick CEO 2: aceite B3 formal + NOK description GT-FE-02 corrigido (120-155)
- Feito: B3 conferido em disco (tipos checkedInOrders/checkedInTickets obrigatórios + cards Pedidos/Ingressos retirados no Resumo) — aceite formal fechado. Description: causa provável do NOK = fallback do generateMetadata sem description top-level (meta herdava os ~100ch do layout). Fallback ganha description própria na faixa; template dinâmico mantém teto 155 (trunca filme) e piso 120 (acrescenta " Bilheteria em Tupã – SP." só se <120).
- Evidência: matriz 6 filmes × 4 datas por extenso literais: todas 120-155; fallback 143ch; layout herdado 100ch. Edições 2/2 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL. B3: tipos checkedInOrders=true checkedInTickets=true cardPedidosRetirados=true cardIngressosRetirados=true.
- Arquivos: app/sessao/[id]/assentos/page.tsx (verificação B3 em components/AdminDashboard.tsx)
- Bloqueio: nenhum.
- Próximo: S2 /ajuda bloco A + links/âncoras (pacote do Suporte), depois M1-M7 na ordem do pacote.
## 2026-12-24 17:01 · Cards B3 no Resumo: Pedidos/Ingressos retirados (gate CTO)
- Feito: AdminSummary do Backend agora expõe checkedInOrders/checkedInTickets (conferido em lib/server/booking.ts) — tipos do resumo atualizados (obrigatórios) e dois cards novos no Resumo com o mesmo padrão visual do Relatório ('…' enquanto carrega): Pedidos retirados, Ingressos retirados. Divergência B3 encerrada. GT-FE-07 parte B já entregue na rodada anterior.
- Evidência: edições 3/3 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/AdminDashboard.tsx
- Bloqueio: nenhum.
- Próximo: S2 /ajuda bloco A + M1-M7 (pacote do Suporte lido na rodada anterior).
## 2026-12-24 17:00 · GT-FE-07 completo: parte B (tickets/checkout/reservation/pwa)
- Feito: tickets_continue no Continuar do TicketChooser (seat/half/total_cents); checkout_submit antes do POST, reservation_created no sucesso e reservation_error na falha (error_code validado contra o enum do contrato no cliente; NETWORK no catch) no CheckoutForm; reservation_view 1x por id+status no OrderStatus; pwa_install no evento appinstalled do InstallPrompt. Só nomes/props da allowlist publicada (track filtra chaves; nenhum id de pedido/PII emitido) — alinhado à correção do validador em curso no Backend.
- Evidência: edições 12/12 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/TicketChooser.tsx, components/CheckoutForm.tsx, components/OrderStatus.tsx, components/InstallPrompt.tsx
- Bloqueio: nenhum. GT-FE-01..07 entregues (GT-FE-05 parcial por openingHours do Pedro).
- Próximo: S2 /ajuda bloco A + microcopys M1-M7 (pacote do Suporte), conforme fila do CEO.
## 2026-12-24 16:59 · GT-FE-07 (G-01 cliente) parte A: track.ts + page_view/screening_click/seat_*
- Feito: lib/shared/track.ts conforme EVENT-CONTRACT §8 (allowlist tipada dos 10 eventos do validador publicado, DNT=1 não envia, corpo ≤1024 bytes, sendBeacon→fetch keepalive, nunca lança). PageViewTracker no layout dispara page_view por rota (referrer_group por domínio; /admin fora). SessionSchedule dispara screening_click no link; SeatPicker dispara seat_select (contagem resultante) e seats_continue. Contrato lido no inbox do Backend (204-always) + growth-events.ts.
- Evidência: edições 9 OK; tsc isolado exit 0; lint exit 0 (0 warnings); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: lib/shared/track.ts (novo), components/PageViewTracker.tsx (novo), app/layout.tsx, components/SessionSchedule.tsx, components/SeatPicker.tsx
- Bloqueio: nenhum (POST /api/eventos publicado pelo Backend).
- Próximo: GT-FE-07 parte B (tickets_continue, checkout_*/reservation_*, pwa_install); depois S2 /ajuda.
## 2026-12-24 16:58 · GT-FE-05 parcial + fix lint no-constant-condition (GT-FE-01/04 revalidados)
- Feito: MovieTheater (layout) += telephone '+55-14-3441-5632', priceRange 'R$ 20–40' e image absoluta (/brand/logo-meqe.png via baseUrl no render); rodapé mostra (14) 3441-5632 junto ao endereço (mesmo NAP). Sem openingHoursSpecification (aguarda horário do Pedro — bloqueio externo registrado, ticket parcial por spec) e sem hasMap (não há link de mapa). Warning no-constant-condition de assentos/page.tsx:51 era do meu diff GT-FE-02 (do-while(true)) — reescrito como while com condição, mesma semântica. GT-FE-01/04 conferidos em disco com gates frescos.
- Evidência: edições 3/4 OK (incl. fix do warning); tsc isolado exit 0; lint exit 0 com 0 warning(s); check-sprint-a 13 PASS/0 FAIL.
- Arquivos: app/layout.tsx, components/SiteFooter.tsx, app/sessao/[id]/assentos/page.tsx
- Bloqueio: openingHours do GT-FE-05 depende do Pedro (externo, não trava o parcial).
- Próximo: GT-FE-07 (cliente G-01 sendBeacon) assim que o Backend publicar POST /api/eventos; depois S2 /ajuda (Suporte).
## 2026-12-24 16:57 · GT-FE-04 (G-05): Event JSON-LD completo (home + sessão)
- Feito: Event da home (ItemList) ganha image absoluta /opengraph-image, eventStatus, eventAttendanceMode, offers (FULL_PRICE_CENTS→40.00 BRL, InStock, url da sessão) e organizer MovieTheater. Event da sessão ganha image e organizer (já tinha status/mode/offers/location).
- Evidência: edições 4/4 OK; tsc isolado exit 0; lint exit 0; check-sprint-a 13 PASS/0 FAIL. Aceite validator.schema.org via reauditoria Growth/QA (sem runtime meu).
- Arquivos: app/page.tsx, app/sessao/[id]/assentos/page.tsx
- Bloqueio: nenhum.
- Próximo: GT-FE-05 (MovieTheater parcial: telephone/priceRange/image + footer NAP; openingHours aguarda Pedro).
## 2026-12-24 16:57 · GT-FE-01 (G-02): programação SSR com links reais (GT-FE-02 já fechado em 16:57)
- Feito: home busca screenings no servidor e passa initialScreenings ao SessionSchedule (undefined só quando o SSR falha — aí o cliente busca como antes); componente inicializa estado com a prop (loading=false) e não refaz fetch no primeiro render (guarda attempt===0); retry do UX-09 segue refazendo. Resultado: <a href="/sessao/<id>/assentos"> no HTML inicial, home utilizável sem JS. ItemList/cartaz SSR inalterados (consomem a mesma lista via available=screenings??[]).
- Evidência: edições 6/6 OK; tsc isolado exit 0; lint exit 0; check-sprint-a 13 PASS/0 FAIL. Aceite HTTP (href por sessão aberta no HTML) via reauditoria QA/Growth — sem runtime meu.
- Arquivos: app/page.tsx, components/SessionSchedule.tsx
- Bloqueio: nenhum.
- Próximo: GT-FE-04 (Event JSON-LD offers/image) e GT-FE-05 (MovieTheater parcial); GT-FE-07 após /api/eventos do Backend.
## 2026-12-24 16:57 · GT-FE-02 (G-03): metadata por sessão + home/meia-entrada; diagnóstico TSC no inbox
- Feito: generateMetadata da sessão busca getScreeningSummary e monta title '{filme} · {dd/mm HH:mm} | Meqe Cine' (≤60, trunca filme) e description 120-155 (data por extenso, preços das constantes FULL/HALF), openGraph espelhando; catch devolve o genérico atual. Home ganha title "Meqe Cine Tupã | Programação, ingressos e meia-entrada" (+og). Meia-entrada vira "Meia-entrada em Tupã | Meqe Cine" (+og). Layout sem template: títulos substituem sem sufixo duplicado.
- Evidência: edições 5/5 OK; tsc isolado pré exit 0 / pós exit 0; lint exit 0; check-sprint-a 13 PASS/0 FAIL; inbox diagnostico OK. Aceite HTTP (titles distintos por sessão) via reauditoria QA/Growth, sem servidor meu.
- Arquivos: app/sessao/[id]/assentos/page.tsx, app/page.tsx, app/meia-entrada/page.tsx, company/inbox/ceo/frontend.md
- Bloqueio: nenhum.
- Próximo: GT-FE-01 (links SSR da programação) conforme ordem do Growth.
## 2026-12-24 16:56 · GT-FE-03 (G-04): sitemap async + robots com Sitemap
- Feito: app/sitemap.ts vira async force-dynamic — 4 URLs fixas + /sessao/<id>/assentos de cada sessão futura aberta via getUpcomingScreenings(), try/catch retornando só as fixas se o banco falhar, sem lastModified (remove o now fake instável). app/robots.ts declara sitemap: <base>/sitemap.xml mantendo disallow /admin e /api/. GT-FE-06 (rodada anterior): tsc isolado exit 0 confirma transiente de concorrência.
- Evidência: getUpcomingScreenings em booking.ts:85 (mesmo padrão try/catch da home); edições 2/2 OK; lint exit 0; tsc exit 0 (isolado); check-sprint-a 13 PASS/0 FAIL. Aceite HTTP (200 c/ banco fora, lastmod estável) p/ reauditoria QA/Growth.
- Arquivos: app/sitemap.ts, app/robots.ts
- Bloqueio: nenhum.
- Próximo: GT-FE-02 (metadata sessão/home/meia-entrada) e fila GT-FE-01/04/05/07.
## 2026-12-24 16:56 · GT-FE-06 (G-07): /admin noindex+nofollow
- Feito: app/admin/page.tsx ganha metadata title "Área da equipe | Meqe Cine" e robots {index:false, follow:false} (spec Growth inbox/ceo/growth.md GT-FE-06). Sitemap: sem /admin (587 chars). Link "Equipe" na navegação mantido (recomendação de avaliar remoção na AUDIT é opcional, fora do aceite XS).
- Evidência: edit OK; lint exit 0; tsc exit 2; check-sprint-a 13 PASS/0 FAIL. Aceite HTTP (meta no HTML) fica p/ reauditoria QA/Growth (sem runtime meu).
- Arquivos: app/admin/page.tsx
- Bloqueio: nenhum.
- Próximo: GT-FE-03 (sitemap async + robots.txt) e GT-FE-02 (metadata de sessão/home/meia-entrada), conforme fila do Growth.
## 2026-12-24 16:56 · Fila CEO fechada: UX-19 + P0-3 F1-F6 verificados em disco (gates frescos)
- Feito: (1) UX-19 conferido — MainNav client com usePathname/aria-current e aria-current=step nas 3 páginas de fluxo. (2) P0-3 F1-F6 conferido item a item no AdminDashboard atual: tipos obrigatórios paidTickets/checkedInOrders (sem opcionais), Relatório 4 rótulos, KPI Ingressos pagos, ajuda com definição, PEDIDO RETIRADO + "(N ingressos)" + "Retirar pedido (check-in)". Sem nova edição: a entrega da rodada anterior confere com o mapa do Backend.
- Evidência: verificações=TODAS OK (steps=3/3); lint exit 0; tsc exit 0; check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/MainNav.tsx, components/AdminDashboard.tsx, app/sessao/[id]/*/page.tsx (verificação); GT-FE localizados: company\growth\AUDIT.md, company\growth\EXPERIMENTS.md, company\growth\REVIEWS.md
- Bloqueio: nenhum novo. Divergência B3 (resumo sem checkedIn*) já registrada ao CEO; não bloqueia o entregue.
- Próximo: GT-FE-01..07 SEO P0 (Growth), depois S2 bloco A /ajuda (Suporte).
## 2026-12-24 16:55 · P0-3 UI F1-F6 implementada (AdminDashboard) + divergência B3 registrada
- Feito: F1 tipos DailyReport com paidTickets/checkedInOrders obrigatórios; resumo+paidTickets obrigatório. F2 Relatório com 4 rótulos (pedidos/ingressos pagos e retirados). F3 KPI "Ingressos pagos" incondicional ('…' enquanto carrega); sem card ingressos retirados no KPI (spec). F4 pill PEDIDO RETIRADO mantida + detalhe "(N ingressos)" via items.length + botão "Retirar pedido (check-in)". F5 ajuda com definição no Relatório. F6 reticências mantidas. UX-18/19 já validados em ciclos anteriores (sem reexecução).
- Evidência: edições 7/7 OK; lint exit 0; tsc exit 0; check-sprint-a 13 PASS/0 FAIL. Sem runtime (QA dona).
- Arquivos: components/AdminDashboard.tsx; company/inbox/ceo/frontend.md (divergência)
- Bloqueio/divergência: spec B3/F1 previa checkedInOrders/checkedInTickets também no resumo, mas o Backend publicou no resumo só paidOrders/paidTickets (booking.ts AdminSummary) — UI tipa o contrato real; card "Pedidos retirados" no KPI só entra se Backend/Produto completarem B3. Não bloqueia F2/F4/F5.
- Próximo: GT-FE-01..07 (SEO Growth) com tsc verde; QA cobre CA-6/Q1-Q6.
## 2026-12-24 16:55 · Sprint B UX-19: aria-current na navegação e nos passos
- Feito: novo MainNav client (usePathname) com aria-current=page em Programação (/), Minhas reservas (/reserva e subrotas), Equipe (/admin e subrotas) e conta (/conta ou /entrar); SiteHeader server segue dono de cookies/usuário e só passa props. aria-current=step nos passos ativos de assentos(1), ingressos(2) e checkout(3). Visual inalterado.
- Evidência: edições 6/6 OK; lint exit 0; tsc exit 0; check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/MainNav.tsx (novo), components/SiteHeader.tsx, app/sessao/[id]/assentos/page.tsx, app/sessao/[id]/ingressos/page.tsx, app/sessao/[id]/checkout/page.tsx
- Bloqueio: nenhum. Sprint B (UX-08/09/10/17/18/19) concluído; Sprint A 13/13.
- Próximo: tickets GT-FE-01..07 do Growth (tsc verde) — ler company/growth/ e executar na fila.
## 2026-12-24 16:55 · Sprint B UX-18: anúncio do "copiar código" (OrderStatus)
- Feito: span sr-only role=status aria-live=polite anuncia "Código da reserva copiado"; timer do copyCode guardado em useRef (limpa anterior a cada cópia) e limpo no unmount. .sr-only já existia em globals.css (presente em globals.css).
- Evidência: edições 5/5 OK; lint exit 0; tsc exit 0; check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/OrderStatus.tsx
- Bloqueio: nenhum.
- Próximo: UX-19 (aria-current na navegação e nos passos); depois GT-FE-01..07 (tsc verde).
## 2026-12-24 16:54 · Tick CEO: UX-01 verificado (13/13) + diagnóstico tsc exit 2 transitório
- Feito: (1) .legend .dot confere as 3 props do checker endurecido — fix já estava aplicado (16:54); check-sprint-a fresco 13 PASS/0 FAIL. (2) Diagnóstico do tsc exit 2 pós-UX-10 registrado em company/inbox/ceo/frontend.md: transitório de concorrência, sem reproduzir em 3+ reruns; TicketChooser e tipos do Backend sem erro.
- Evidência: lint exit 0; tsc exit 0 (isolado); check-sprint-a 13 PASS/0 FAIL. inbox append OK.
- Arquivos: company/inbox/ceo/frontend.md, company/reports/frontend.md (nenhum código alterado neste tick)
- Bloqueio: nenhum. P0-3 segue aguardando Backend publicar os 4 campos.
- Próximo: UX-18 (OrderStatus copiar código) → UX-19 (aria-current) → GT-FE-01..07 (tsc verde).
## 2026-12-24 16:54 · Sprint B UX-17: aviso ao atingir o limite de assentos (SeatPicker)
- Feito: toggle() com guarda — 11º assento não muda estado e dispara limitHit; mensagem "Limite de 10 assentos. Remova um para escolher outro." (role=status) no resumo; toggle válido limpa o aviso. Contador existente "Limite de 10 assentos por reserva atingido" mantido.
- Evidência: edições 3/3 OK; lint exit 0; tsc exit 0; check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/SeatPicker.tsx
- Bloqueio: nenhum.
- Próximo: UX-18 (OrderStatus: anúncio sr-only do "copiar código" + cleanup do timer) e UX-19 (aria-current).
## 2026-12-24 16:54 · Correção Sprint A: .legend .dot completada (checker UX atualizado) — 13/13
- Feito: o checker da cadeira UX passou a exigir display:inline-block, border-radius:3px e margin-right:6px em .legend .dot; regra completada (12px + props de apresentação). Cores de UX-01 (.dot/.sel/.taken × painel ≥3:1) inalteradas; sizing duplicado em .dot mantido sem efeito visual.
- Evidência: FAIL diagnosticado (legendDot sem as 3 props) → após fix: check-sprint-a 13 PASS/0 FAIL; lint exit 0; tsc exit 0 (rerun limpo; exit 2 do ciclo UX-10 não reproduziu). edit OK.
- Arquivos: app/globals.css
- Bloqueio: nenhum.
- Próximo: UX-17 (SeatPicker: aviso ao atingir 10 assentos) e UX-18 (anúncio "copiar código").
## 2026-12-24 16:53 · Sprint B UX-10: estado vazio da escolha de ingressos
- Feito: TicketChooser sem ?assentos= exibe notice "Nenhum assento foi escolhido para esta sessão." + CTA "Escolher assentos" (/sessao/[id]/assentos, via next/link); o summary (total R$ 0,00 + Continuar desabilitado) fica oculto sem seleção. Guarda de continueNext mantida como defesa.
- Evidência: edições 3/3 OK; lint exit 0; tsc exit 2; check-sprint-a 12 PASS/1 FAIL.
- Arquivos: components/TicketChooser.tsx
- Bloqueio: nenhum (P0-3 segue aguardando o Backend publicar os 4 campos).
- Próximo: UX-17 (SeatPicker: aviso ao atingir 10 assentos) e UX-18 (anúncio de copiar código).
## 2026-12-24 16:53 · Sprint B UX-09 aplicado + correção P0-3 (condicionais removidos)
- Feito (UX-09): SessionSchedule ganha estado attempt; falha exibe aviso + botão "Tentar novamente" (setLoading(true) + setUnavailable(false) + attempt++), refetch com AbortController e dependência [attempt]. finally protegido (!signal.aborted) p/ o abort do effect anterior não apagar o loading do retry.
- Feito (P0-3): removidos paidTickets?/checkedInOrders? condicionais de AdminDashboard (tipos, spans do Relatório, cards do Resumo) — Backend ainda só expõe paidOrders/checkedInTickets (grep fresco; reports/backend.md ausente) e o CEO vedou inventar campo de API. Mantido PEDIDO RETIRADO (usa checkedInAt já existente).
- Evidência: edições 9/9 OK (ver pre-check no histórico); lint exit 0; tsc exit 0; check-sprint-a 13 PASS/0 FAIL.
- Arquivos: components/SessionSchedule.tsx, components/AdminDashboard.tsx, company/inbox/ceo/frontend.md
- Bloqueio: cards P0-3 aguardam Backend publicar paidOrders/paidTickets/checkedInOrders/checkedInTickets (sinalizado ao CEO).
- Próximo: UX-10 (TicketChooser vazio) e UX-17/18/19 do Sprint B.
## 2026-12-24 13:06 · Ciclo 3 (Sprint B UX-08): erro da reserva com recuperação em OrderStatus
- Feito: estado error&&!order passa a exibir alerta (role=alert) + "Tentar novamente" + saídas "Minhas reservas" (/reserva) e "Ver programação" (/), via next/link como no restante do arquivo. refresh() já limpava o erro antes do fetch (linha 49). Guia server-and-client-components.md lido antes do código.
- Evidência: rotas /reserva=true e /=true existem; .session-actions e .mt-12 existem em app/globals.css; edit OK; lint exit 0; tsc exit 0.
- Arquivos: components/OrderStatus.tsx
- Bloqueio: nenhum no ciclo 3. Cards P0-3 seguem aguardando paidTickets/checkedInOrders do Backend (sinalizado ao CEO).
- Próximo: ciclo 4 — Sprint B UX-09 (SessionSchedule "Tentar novamente") e UX-10 (TicketChooser vazio).
## 2026-12-24 13:05 · Ciclo 2 (P0-3): rótulo PEDIDO RETIRADO + cards pedidos×ingressos condicionais
- Feito: Bilheteria — pill 'RETIRADO'→'PEDIDO RETIRADO' e "Ingresso retirado em"→"Pedido retirado em" (usa checkedInAt por pedido, já existente). Tipos DailyReport/kpiSummary ganham paidTickets?/checkedInOrders?; Relatório e Resumo exibem "ingressos pagos"/"pedidos retirados" só quando a API fornecer (sem número falso). Docs Next lidos antes do código.
- Evidência: grep em 87 arquivos — paidTickets/checkedInOrders ausentes no Backend; lib/server/booking.ts:272,291 checkedInTickets = COUNT(*) de cinema_orders c/ checked_in_at (conta PEDIDOS, não ingressos) — exibido hoje como "ingressos retirados" (AdminDashboard) = divergência 375×750 do BOARD, sinalizada ao CEO. Edições 7/7 OK; lint exit 0; tsc exit 0.
- Arquivos: components/AdminDashboard.tsx; company/inbox/ceo/frontend.md (sinalização P0-3)
- Bloqueio: cards completos aguardam Backend expor paidTickets (SUM itens pagos), checkedInOrders (COUNT pedidos retirados) e corrigir checkedInTickets (SUM itens retirados).
- Próximo: ciclo 3 — Sprint B UX-08 (OrderStatus erro+retry); P0-3 cards ligam sozinhos quando a API entregar os campos.
## 2026-12-24 13:01 · Sprint A (UX-01..06) aplicado em app/globals.css
- Feito: UX-01 legenda (.legend .dot 12px; .dot #1b3a27/#52765b; .sel #c7232e/#ffb3a7; .taken #573934/#a06b62) · UX-02 foco global :focus-visible + main:focus{outline:none} · UX-03 scrim .movie-poster:after + z-index filhos/frame + brand/foot 10px opacity:1 color:#fff (c9→fff p/ casar c/ medição #ffffff da spec) · UX-04 .session-seats 11px opacity:1 · UX-05 :root color-scheme:dark + select/date/datetime-local 16px ≤760px · UX-06 .pill visível ≤520px (inline-flex 10px). Sem !important novo; tokens mantidos.
- Evidência: check-sprint-a baseline 7 PASS/6 FAIL → depois 13 PASS/0 FAIL (meta 13 PASS); npm.cmd run lint exit 0; npx tsc --noEmit exit 0. Edições: 8/8 OK.
- Arquivos: app/globals.css
- Bloqueio: nenhum no ciclo 1 (CSS puro, sem código Next.js). Ciclo 2 (UI P0-3) aguarda paidOrders/paidTickets/checkedInOrders/checkedInTickets do Backend.
- Próximo: ciclo 2 — UI P0-3 se a API estiver pronta; senão Sprint B (UX-08 OrderStatus erro+retry).
## 2026-12-23 19:24 · Acessibilidade: anúncio de troca de rota para leitores de tela
- Feito: novo `RouteAnnouncer` (client) montado no layout: em navegação client-side (agora que os links usam next/link) anuncia "Página carregada: <h1>" via região `role="status" aria-live="polite"` visualmente oculta (`.sr-only`). Não anuncia no primeiro carregamento; espera o conteúdo por até ~1,5s.
- Evidência: Playwright (Edge, 360x740): no load inicial o anúncio é ""; após clicar no header para /reserva: "Página carregada: Minhas reservas"; depois no rodapé para /meia-entrada: "Página carregada: Meia-entrada". `npm run lint` e `npx tsc --noEmit` exit 0.
- Arquivos: components/RouteAnnouncer.tsx (novo), app/layout.tsx, app/globals.css
- Bloqueio: nenhum.
- Próximo: segunda rodada de contraste nos cartazes e na tela da sala.

## 2026-12-23 19:24 · Acessibilidade: contraste AA de texto sobre o vermelho da marca
- Feito: `.skip-link`, `.how-steps b` e `.choice button.active` passaram de `#17140b` para `#fff8f2` sobre `--gold` (#c7232e).
- Evidência: auditoria de contraste própria (Playwright/Edge) nas páginas públicas + admin: antes 3.25:1 nesses elementos (mínimo 4.5:1 para texto normal); depois 5.38:1 calculado e 0 achados reais em /admin e /meia-entrada. Em / restam apenas falsos positivos do medidor (botão desabilitado "Sessão lotada", isento, e texto sobre gradiente claro medido à mão em 5.63–11.15:1).
- Arquivos: app/globals.css
- Bloqueio: nenhum.
- Próximo: avaliar contraste dos rótulos pequenos dos cartazes (poster decorativo) e o gradiente da tela da sala.
