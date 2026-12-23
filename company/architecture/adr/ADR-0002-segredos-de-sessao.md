# ADR-0002 - Separacao dos segredos de sessao e administracao

- **Status:** Proposto (arquitetura aprovada pelo CTO; implementacao e do Backend com revisao de Seguranca)
- **Data:** 2026-12-23
- **Autor:** CTO

## Contexto

Hoje `CINEMA_ADMIN_TOKEN` e usado para tres fins: autenticar admin por Bearer, assinar a sessao admin (`security.ts`) e assinar a sessao de cliente (`accounts.ts`, `sessionSecret()`). Uma unica credencial comprometida derruba cliente e admin juntos; rotacionar derruba todas as sessoes; nao ha como revogar um escopo sem o outro.

## Decisao proposta

Separar em tres variaveis de ambiente, cada uma com >= 32 bytes aleatorios:

| Variavel | Uso |
|---|---|
| `CINEMA_ADMIN_TOKEN` | Bearer legado do painel (manter por compatibilidade) |
| `ADMIN_SESSION_SECRET` | HMAC do cookie `meqe_admin` |
| `USER_SESSION_SECRET` | HMAC do cookie `meqe_user` e ids opacos de sessao |

Regras: sem fallback silencioso entre segredos em producao (falhar com 503 se faltar); `.env.example` atualizado; rotacao documentada (trocar `USER_SESSION_SECRET` invalida todas as sessoes de cliente - aceitavel em incidente).

## Consequencias

- Positivo: escopo de comprometimento/rotacao limitado; permite revogar sessoes de cliente sem tocar no admin.
- Negativo: mais configuracao de deploy; precisa de janela de transicao para nao derrubar sessoes existentes.
- Verificacao: testes unitarios de assinatura/validacao de cookie por segredo e e2e de login/logout.

## Pendencias

- Seguranca revisa limites, rotacao e a confianca em `x-forwarded-for` (mesmo ADR ou ADR proprio).
