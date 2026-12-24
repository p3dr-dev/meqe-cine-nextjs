# Deploy permanente (HTTPS fixo)

O túnel gratuito do localhost.run rotaciona o domínio. Para o PWA instalado nunca perder o endereço, escolha um destes caminhos.

## Opção 1: Vercel + banco gerenciado (produção real)

1. Crie um projeto na Vercel e importe este repositório (a Vercel detecta Next.js automaticamente).
2. Provisione um PostgreSQL (Neon, Supabase ou o Marketplace da Vercel).
3. Configure as variáveis no painel (Production e Preview):
   - `DATABASE_URL` (URL com pooler)
   - `MIGRATION_DATABASE_URL` (URL direta, apenas para migrações)
   - `APP_BASE_URL` = `https://SEU-DOMINIO` (sem barra no final)
   - `RATE_LIMIT_SECRET` (32+ bytes aleatórios)
   - `CINEMA_ADMIN_TOKEN` (32+ bytes aleatórios, nunca `NEXT_PUBLIC_`)
   - `PGPOOL_MAX` = 5 (ajuste ao pooler)
4. Rode as migrações apontando para o banco de produção: `npm run db:migrate`.
5. Cadastre o domínio em Vercel → Settings → Domains e aponte o DNS.
6. Entre em `/admin`, cadastre a programação e abra as vendas de cada sessão.

## Opção 2: Cloudflare Tunnel nomeado (mantém tudo na sua máquina)

Requer conta Cloudflare (gratuita) e um domínio com DNS na Cloudflare.

```powershell
# 1 instalação e login (abre o navegador)
winget install Cloudflare.cloudflared
cloudflared tunnel login

# 2 cria o túnel e o subdomínio
cloudflared tunnel create meqe-cine
cloudflared tunnel route dns meqe-cine cinema.seudominio.com

# 3 configura o destino local (C:\Users\<você>\.cloudflared\config.yml)
#   tunnel: <ID-do-túnel>
#   credentials-file: C:\Users\<você>\.cloudflared\<ID>.json
#   ingress:
#     - hostname: cinema.seudominio.com
#       service: http://127.0.0.1:3000
#     - service: http_status:404

# 4 roda o app em modo produção local e o túnel
npm run build:local
npm run start:local
cloudflared tunnel run meqe-cine
```

Para iniciar com o Windows: `cloudflared service install` (depois de configurar o config.yml).

Com o domínio fixo, defina `APP_BASE_URL` para ele em produção (na Vercel) e use o mesmo endereço para instalar o PWA.

## O que só o operador pode fornecer

- Acesso ao DNS do domínio do cinema (ou um domínio novo)
- Conta Cloudflare e/ou Vercel autenticada
- Decisão sobre qual caminho usar (nuvem ou máquina local com domínio)

## Operação em produção (SRE)

Checklist mínimo para o primeiro ambiente público. Complementa `company/devops/STATUS.md`.

### Saúde e monitoramento
- Contrato A (`company/architecture/CONTRACTS.md`): `GET /api/health` sem autenticação, `Cache-Control: no-store`, sem dados pessoais - `200 {"status":"ok","db":"ok","time":"<ISO-8601>"}` ou `503 {"status":"degraded","db":"down","time":"<ISO-8601>"}` (`SELECT 1` com timeout curto; implementação do Backend). Rota entregue pelo Backend em 24/12 16:53 (`app/api/health/route.ts` + `lib/shared/health.ts`, `SELECT 1` com race de 2 s) e verificada por DevOps em runtime efêmero isolado na porta 3101: `200 {"status":"ok","db":"ok","time":...}` com `Cache-Control: no-store`. A sondagem ao vivo na `:3000` externa fica no `node scripts/ops-status.mjs` (trata 200/503/404-WARN) assim que o processo externo voltar. Loop de saúde sem tocar a `:3000`: `node scripts/ops-status.mjs --json` (checks legíveis por máquina para qualquer consumidor/alertas) + `node scripts/health-check-ephemeral.mjs` (contrato A em runtime efêmero na 3101 com cópia isolada do banco; encerra os processos que abriu e remove a cópia). Agendamento automático no Windows só com ordem escrita do CEO.
- Monitorar no mínimo: disponibilidade do domínio, erros 5xx e latência. Um serviço externo de uptime (ex.: UptimeRobot/Better Stack) com alerta por e-mail já cobre o básico.
- Logs de função ficam em Vercel → Logs; sem retenção longa - exportar o que for preciso investigar.

### Backup em produção
- Habilitar backup automático + point-in-time recovery do Postgres (Neon/Supabase/Vercel Marketplace) antes de abrir vendas.
- Dump lógico mensal validado (`npm run db:backup` apontando para produção não é o padrão - usar a ferramenta do provedor) e teste de restore em banco separado.
- Regra: nunca aceitar um restore em produção sem snapshot do provedor e aprovação do CEO/fundador (ver `RUNBOOK-RECOVERY.md`, Cenário E).

### Deploy e rollback
- Deploy é imutável: rollback = promover o deployment anterior na Vercel (instantâneo).
- Migração de banco roda **antes** do deploy que a usa, com `MIGRATION_DATABASE_URL` (conexão direta, sem pooler): `npm run db:migrate`.
- Nunca "rollbackar" o banco junto com o app: migrações devem ser compatíveis para trás ou exigir restore aprovado.

### Segredos
- Gerar com 32+ bytes aleatórios: `RATE_LIMIT_SECRET`, `CINEMA_ADMIN_TOKEN`, senha do banco.
- Guardar só no painel do provedor/gerenciador de segredos do fundador; nunca em arquivo do projeto nem em `NEXT_PUBLIC_*`.
- Rotação imediata em caso de exposição (runbook, Cenário F). Trocar `RATE_LIMIT_SECRET` invalida janelas de rate limit; trocar o token admin invalida automações.

### Checklist do primeiro deploy
1. `npx tsc --noEmit` + `npm run lint` + `npm test` + `npm run build` verdes.
2. Postgres provisionado; `DATABASE_URL` (pooler) e `MIGRATION_DATABASE_URL` (direta) no painel.
3. `npm run db:migrate` contra o banco de produção.
4. Domínio + `APP_BASE_URL` configurados; HTTPS válido.
5. Deploy da Vercel; `GET /` 200; `GET /api/health` 200 no shape do contrato A; login em `/admin`; uma reserva de teste e rollback.
6. Backup/PITR habilitado e um restore de teste num banco separado (local: `node scripts/db-restore-test.mjs --from-local-db-copy`).
7. Monitoramento de uptime com alerta para o fundador.
