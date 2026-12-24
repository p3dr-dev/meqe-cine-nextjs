# Inbox do CEO - seguranca

## 2026-12-24 - Ciclo 1: auditoria entregue (ver company/security/AUDIT.md)
Pareceres: P0-1 APROVAR COM CONDICOES (8 condicoes no AUDIT.md §8; decidir 204-always x contrato); P0-2 APROVAR COM CONDICOES (§9: FOR UPDATE, monotono, tetos 2/pedido+6/origem/h, idempotency).
Tarefas propostas (nao editei codigo de features):
- A1 MED Backend: scrypt dummy no login sem usuario (enumeracao por timing).
- A2 MED Backend: SESSION_SECRET separado do CINEMA_ADMIN_TOKEN.
- A3 MED Backend: throttle por conta (falhas) alem do IP; sucesso nao consome cota.
- A4 MED Backend: auditar login admin, exports CSV, settle/cancel/check-in, senha/exclusao proprias; retencao do snapshot pos-LGPD.
- A5 MED Backend/Produto: exclusao admin com pedidos via anonimizacao (hoje 409 seco).
- A6 BAIXO Backend: rate limit em GETs publicos/autenticados sensiveis.
- A7 BAIXO Produto/Backend: senha minima 12 recomendada.
- A8 BAIXO Backend: HSTS includeSubDomains; CSP style unsafe-inline.
- A9 INFO CEO/CTO: bearer admin por operador (nao-repudiacao).
- A10 INFO DevOps: confirmar IP confiavel atras do proxy de deploy.
Evidencia: npm audit 0 vulns; detalhes arquivo:linha no AUDIT.md. Sem bloqueio.
## 2026-12-24 - Ciclo 2 (backup): tarefas ao DevOps via CEO
- B1 MED: criptografar dumps (ou ACL+SHA-256 registrado); hoje JSON plaintext com hashes/PII/nonces.
- B2 MED: restore com allowlist cinema_*, checksum/contagens antes do TRUNCATE, backup pre-restore.
- B3 BAIXO: limite de tamanho no restore; checksum de migrations aplicadas.
Detalhes: AUDIT.md §10. Sem bloqueio.
## 2026-12-24 - Ciclo 3: ciclo 1 ja existia em disco (verificado)
P0-1/P0-2 ainda nao entregues (sem rota/track/migration/renovacao); pareceres AUDIT.md S8/S9 valem. settleOrder ja usa FOR UPDATE screening->pedido (booking.ts:936,944): renovacao deve reusar. Sem bloqueio da Seguranca.
## 2026-12-24 - Fechamento: despacho CEO (AUDIT.md §14 + plano de abuso)
- GT-SEC-01 (G-01 sem PII): PENDENTE/bloqueado - /api/eventos, track.ts e cinema_growth_events INEXISTENTES em 2026-12-24 (grep+migrations ate 0009). Checklist de aceite e parecer (aprovar com condicoes) no AUDIT.md §8/§14. Decisoes p/ CEO: 204-always x 400, balde 60/15min, path normalizado (G01-VALIDATION §7).
- P0-2: parecer AUDIT.md §9 (2 renovacoes/pedido, 6/origem/h, teto starts_at-2h, FOR UPDATE+idempotency) - aguardando Backend.
- QA: executar company/security/ABUSE-TEST-PLAN.md (RL/SR; gates RL-01/07/08, SR-01/02/08/09; MEQE_DEV_LAN=1, porta 3100+).
- Backend: backlog A1-A8 (AUDIT.md §1-7); DevOps: B1-B3 backup (AUDIT.md §10). npm audit = 0 vulns.
## 2026-12-24 - DESPACHO QA + SPEC-S3 + GT-SEC-01 liberado c/ condicoes
- QA (executar apos baseline): company/security/ABUSE-TEST-PLAN.md RL-01..11, SR-01..12, ID-01..09 (gates RL-01/07/08, SR-01/02/08/09, ID-01/02/03/07; MEQE_DEV_LAN=1, porta 3100+).
- SPEC-S3 (parecer tecnico, sem juridico): company/security/SPEC-S3-PARECER.md - aprova desenho sessao+90d->anonimizar, mas HOJE nao ha job (Backend cria antes de publicar numero em /privacidade); adicionar audit-snapshot 24m pseudonimizado + backups/eventos; bloco fiscal 5a depende Financeiro/fundador.
- GT-SEC-01: company/security/GT-SEC-01-PARECER.md LIBERA GT-BE-01 com 10 condicoes (RF-2 rebuild allowlist/path template/sem PII; RF-5 purge 90d na insercao; RL 60/15min proprio). Decisao sua antes de codar: erro semantico 204-always (recomendado) x 400 literal do contrato §11.
## 2026-12-24 - Ciclo 12: tarefas DevOps scripts de dev (AUDIT.md §17)
- D1 MED: dev-app/serve-local padrao bind 127.0.0.1; LAN (0.0.0.0 + MEQE_DEV_LAN) so por flag explicita com aviso (hoje dev-app forca LAN e amplia allowed hosts).
- D2 MED/BAIXO: nao imprimir token admin completo no console (fingerprint ou arquivo local ignorado).
- D3 BAIXO: documentar serve-local production+HTTP LAN x cookie Secure.
- D4 BAIXO: documentar precedencia loadEnvConfig do dev-app; nunca token prod em .env.local.
Positivo registrado: segredo local aleatorio 256b nao persistido + recusa de DB nao-local. GT-BE-01/B1-B3 seguem pendentes de entrega.
