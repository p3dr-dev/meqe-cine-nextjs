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
