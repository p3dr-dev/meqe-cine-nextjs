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
