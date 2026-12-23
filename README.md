# Meqe Cine

Aplicação Next.js + TypeScript para consultar sessões, escolher assentos e criar pré-reservas persistentes.

## Estado comercial

- As reservas e os assentos ficam no PostgreSQL; não há `localStorage` como fonte de disponibilidade.
- Cada pedido reserva os assentos em uma transação, expira em 15 minutos e pode ser repetido com segurança usando uma chave idempotente.
- O servidor define os preços, verifica os assentos e limita a cota de meia-entrada a 40% da capacidade cadastrada para a sessão.
- A confirmação de pagamento presencial exige autenticação administrativa; para meia-entrada, a equipe precisa marcar os assentos cuja documentação conferiu.
- A tela `/admin` usa cookie `HttpOnly`, `SameSite=Strict` e sessão de uma hora revogável no logout (o nonce fica registrado no banco); tentativas de login são limitadas no banco.
- O gateway permanece neutro. Pix e cartão online não estão ativos. Uma pré-reserva não é pagamento nem ingresso.

## App instalável (PWA)

O site é um PWA: pode ser instalado na tela inicial do Android e do iPhone e como aplicativo no Windows, Mac e Linux (Chrome/Edge), funcionando em modo standalone com shell offline básico.

- O manifest é gerado por `app/manifest.ts`; os ícones ficam em `public/icons/` e são gerados a partir da logo oficial (`public/brand/logo-meqe.png`) com `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate-brand-icons.ps1`.
- O service worker (`public/sw.js`) nunca guarda `/api`, `/admin` nem páginas de reserva em cache; só o shell e assets estáticos.
- Instalação e service worker exigem HTTPS ou localhost. Ao acessar pela rede local via `http://IP:3000`, o navegador mostra o site, mas a instalação como app e o modo offline só ficam disponíveis em `https` (ou no próprio dispositivo via `localhost`).
- Apps nativos de loja (APK/IPA/MSI) não estão incluídos; se forem necessários, o caminho é empacotar este mesmo front-end com Capacitor (Android/iOS) e Tauri ou Electron (desktop).

## Painel do cliente

- `/reserva` permite consultar uma reserva pelo código (UUID) ou link, lista as reservas salvas no próprio aparelho (localStorage, sem envio de dados para o servidor além da consulta do pedido) e, para quem está logado, as reservas vinculadas à conta.
- A página `/reserva/{id}` mostra o status da pré-reserva (ativa, paga, expirada ou cancelada).
- Na conta logada, `/reserva` filtra as reservas por status e permite **cancelar uma pré-reserva aguardando pagamento**; os assentos voltam ao mapa imediatamente.

## Contas

- `/entrar` cria uma conta (nome, e-mail e senha; celular opcional) ou entra em uma existente; `/conta` mostra o perfil e permite editar nome/celular e trocar a senha.
- A sessão fica em cookie `HttpOnly` e `SameSite=Lax` por 8 horas, revogável no logout; trocar a senha encerra as outras sessões da conta.
- Reservas feitas com a conta logada ficam vinculadas a ela e aparecem em `/reserva`; `GET /api/minhas-reservas?limite=&offset=&status=` lista a conta paginada e `DELETE /api/minhas-reservas/{id}` cancela uma pré-reserva ativa da própria conta (exige login).
- O checkout pré-preenche nome, telefone e e-mail com os dados da conta logada; o que o cliente digitar tem prioridade.
- `GET /api/auth/dados` exporta perfil, sessões ativas e reservas da conta em JSON; `DELETE /api/auth/conta` com `{"password":"..."}` exclui a conta, anonimiza os pedidos e encerra as sessões.
- Login, cadastro e troca de senha são limitados no banco a 5 tentativas por janela de 15 minutos por origem.

## Painel administrativo

A tela `/admin` entra apenas com **conta de administrador** (e-mail e senha); o token administrativo (`CINEMA_ADMIN_TOKEN`) fica restrito às chamadas de API, scripts e automações descritos abaixo.

- **Resumo**: KPIs por período (hoje/semana/tudo) e relatório do dia ou dos últimos 7 dias (receita, pedidos pagos, ingressos retirados), com exportação CSV em `/api/admin/relatorio?format=csv&dias=7`.
- **Programação**: busca por filme/código, filtro de vendas abertas/fechadas, ocupação e receita por sessão, edição de título e data/hora, abertura/fechamento de vendas e exclusão de sessões sem pedidos.
- **Bilheteria**: busca, filtro por status e por sessão, ordenação (sessão, valor, status), exportação CSV dos pedidos, confirmação de pagamento, cancelamento e **check-in de ingresso na portaria**.
- **Teclado**: skip links no topo e atalhos `Alt+1` (busca de sessões), `Alt+2` (busca de pedidos), `Alt+3` (ordenação) e `Alt+4` (exportar CSV).

## Contato do cinema

- Meqe Cine · Rua Caingangs, 326 – Centro · Tupã – SP · CEP 17600-070
- Telefone: (14) 3441-5632 · Instagram/Facebook: @meqecine · meqecine.com.br

## Desenvolvimento

Requer Node.js 20.9 ou superior. O modo de desenvolvimento não precisa de PostgreSQL instalado nem de `.env.local`:

1. Execute `npm install`.
2. Execute `npm run dev` e abra o endereço local mostrado no terminal.

Esse comando inicia um PostgreSQL embutido PGlite, persiste os dados em `.local-db/`, aplica as migrações e cria uma sessão demonstrativa local na primeira inicialização. O Next fica acessível na rede local; use um dos endereços `Acesso na rede local` exibidos no terminal. O Postgres continua restrito a `127.0.0.1`. Se não houver `CINEMA_ADMIN_TOKEN` configurado, o comando gera um token aleatório e o mostra no terminal. Os limites de reservas e tentativas de login permanecem ativos. Programação e banco demonstrativos existem apenas nesse modo local; a aplicação de produção não usa esse banco nem gera esse segredo. Para zerar os dados de desenvolvimento, pare o servidor e remova a pasta `.local-db/`.

No Windows PowerShell, use `npm.cmd` se a política local bloquear o comando `npm`.

### Modo produção local (build otimizado + banco embutido)

1. `npm run build:local` gera o build de produção usando `.next-pglite`.
2. `npm run start:local` aplica as migrações, cria a sessão demonstrativa (se o banco estiver vazio) e sobe o Next em modo produção com o PGlite local, acessível na rede.

### Qualidade

- `npm run lint` roda o oxlint em `app`, `components`, `lib`, `scripts` e `tests`.
- `npm test` roda os testes unitários (`tests/*.test.ts`) com `node:test`.
- `npm run test:e2e` roda o teste end-to-end (`scripts/e2e.mjs`) contra um servidor em execução; defina `CINEMA_ADMIN_TOKEN` e, se necessário, `E2E_BASE_URL` e `DATABASE_URL` (cenários que leem o banco).
- `npm run test:offline` sobe o servidor de produção local isolado, abre o site no Edge headless, corta a rede e comprova que a página abre do cache do service worker. Exige `npm run build:local` antes.
- `npm run test:ui` abre o site no Edge headless e percorre os fluxos do navegador contra o servidor em execução (exige `CINEMA_ADMIN_TOKEN`): compra completa (mapa de assentos, tipos de ingresso, meia-entrada com modal, checkout, conflito de assento e itens inválidos), área do cliente (consulta, chips de status, cancelamento, sessões ativas, perfil, senha, exportação e exclusão LGPD), painel administrativo (contas com busca/filtro/ordenação/CSV, auditoria com ação/período/CSV/paginação, Bilheteria com filtros, pagamento, check-in, cancelamento e CSV, Programação com criação/edição/validação/exclusão de sessões), PWA (banner de instalação) e navegação em viewport de celular.
- `npm run test:responsive` abre as páginas principais em 360, 768 e 1280 px no Edge headless e acusa overflow horizontal. Roda contra o servidor em execução.
- `npm run db:backup` salva um dump JSON de todas as tabelas em `backups/` (fora do versionamento); `npm run db:restore -- backups/<arquivo>.json` restaura de forma transacional. Ambos usam o `DATABASE_URL` do banco local ativo.
- `npm run verify` encadeia lint, testes unitários, E2E e o teste offline. Pré-requisitos: servidor de desenvolvimento em execução, `CINEMA_ADMIN_TOKEN`, `DATABASE_URL` e o build local gerado (`npm run build:local`).

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Conexão de aplicação ao Postgres; prefira a URL com pooler fornecida pelo provedor. |
| `MIGRATION_DATABASE_URL` | Conexão direta usada pelo migrador; pode ser igual a `DATABASE_URL` se o provedor não oferecer endereço direto. |
| `APP_BASE_URL` | Origem pública exata, sem caminho, por exemplo `https://cinema.example.br`. |
| `RATE_LIMIT_SECRET` | Chave com pelo menos 32 bytes para guardar somente hashes das origens usadas no limite de reservas. |
| `CINEMA_ADMIN_TOKEN` | Segredo com pelo menos 32 bytes para as operações administrativas. Nunca use prefixo `NEXT_PUBLIC_`. |
| `PGPOOL_MAX` | Máximo de conexões por instância Vercel; o padrão é 5. |

O pool é reutilizado por instância e conectado ao ciclo de vida do Vercel Functions. Dimensione o pooler do banco para a concorrência do projeto e não use credenciais de migração no ambiente de execução do site. Consulte as orientações de [pool de conexões da Vercel](https://vercel.com/kb/guide/connection-pooling-with-functions) e de [transações do node-postgres](https://node-postgres.com/features/transactions).

## Publicação na Vercel

1. Crie um projeto Vercel e conecte um provedor PostgreSQL pelo Marketplace ou forneça as URLs do seu provedor.
2. Cadastre as variáveis no painel da Vercel nos ambientes corretos. Use `APP_BASE_URL` correspondente ao domínio de cada ambiente; a origem é validada em todas as novas reservas.
3. Execute `npm.cmd run db:migrate` apontando `MIGRATION_DATABASE_URL` para a conexão direta do banco antes de abrir as vendas. Não execute migrações a partir de cada requisição web.
4. Cadastre a programação e o mapa real da sala; a instalação começa sem sessões fictícias e com vendas fechadas.
5. Mantenha o gateway online desligado até uma integração com provedor escolhido, incluindo criação de checkout, confirmação por webhook assinado, cancelamentos e reembolsos.

O código envia cabeçalhos de segurança e um CSP com nonce por requisição. Dados de comprador aparecem apenas na API administrativa autenticada e no banco; o site público recebe somente o estado, assentos e total do pedido. Para limitar abuso, a origem da conexão é guardada como hash HMAC e registros anteriores a 24 horas são removidos em solicitações posteriores.

## Programação e sala

A migração `database/migrations/0002_initial_screenings.sql` não cria sessões fictícias. A instalação começa sem programação; a tela lê o mapa cadastrado no banco e aceita formatos de assento como `A1`, `A10` e `PCD-1`. A migração 0003 também fecha dados de demonstração de versões anteriores.

Depois das migrações, a equipe entra em `/admin` com `CINEMA_ADMIN_TOKEN` para cadastrar sessões (que começam fechadas), conferir os dados e abrir vendas explicitamente, consultar pedidos e confirmar pagamento presencial. As chamadas da tela usam um cookie assinado com validade de uma hora. Integrações operacionais também podem chamar as rotas administrativas usando `Authorization: Bearer <CINEMA_ADMIN_TOKEN>`.

Exemplo para criar uma sessão em PowerShell:

```powershell
$headers = @{ Authorization = "Bearer $env:CINEMA_ADMIN_TOKEN" }
$body = @{
  title = 'Nome do filme'
  startsAt = '2027-01-15T20:00:00-03:00'
  seats = @('A1', 'A2', 'A3', 'B1', 'B2', 'PCD-1')
} | ConvertTo-Json
Invoke-RestMethod -Uri "$env:APP_BASE_URL/api/admin/sessoes" -Method Post -Headers $headers -ContentType 'application/json' -Body $body
```

Para fechar a venda de uma sessão, use `PATCH /api/admin/sessoes/{id}` com `{"salesEnabled":false}`. Configure `APP_BASE_URL` e `CINEMA_ADMIN_TOKEN` no terminal ou ambiente de segredos em que executa os exemplos administrativos; o PowerShell não carrega essas variáveis automaticamente de `.env.local`.

## Operação da bilheteria

- `GET /api/admin/pedidos` lista reservas ativas e pedidos pagos recentes, incluindo dados de contato (aceita `limite`, `offset`, `q`, `status=held|paid`, `screeningId` e `sort=recent|oldest|value-desc|value-asc|status`; `format=csv` exporta todas as páginas respeitando os mesmos filtros). Proteja o token e não o envie ao navegador de clientes.
- `PATCH /api/admin/pedidos/{id}` com `{"action":"mark-paid","verifiedHalfSeats":["A1"]}` confirma pagamento na bilheteria. Inclua todos os assentos meia cuja documentação foi conferida. Para pedido sem meia, use uma lista vazia.
- `PATCH /api/admin/pedidos/{id}` com `{"action":"cancel"}` cancela uma pré-reserva ativa e libera os assentos.
- `PATCH /api/admin/pedidos/{id}` com `{"action":"check-in"}` registra a retirada do ingresso pago na portaria (409 se o pedido não estiver pago ou já tiver sido retirado).
- `GET /api/admin/relatorio[?dia=AAAA-MM-DD][&dias=7][&format=csv]` retorna o consolidado do período (receita, pedidos pagos e ingressos retirados) no fuso de São Paulo.
- `GET /api/admin/resumo[?periodo=today|week|all]` retorna os KPIs do painel no período (padrão e valores desconhecidos caem em `all`): `{ period, sessionsOpen, waitingOrders, paidOrders, revenueCents }` - sessões com vendas abertas, pré-reservas ativas, pedidos pagos e receita da bilheteria.
- `POST /api/admin/contas` cria uma conta de administrador (nome, e-mail e senha) e `POST /api/admin/contas/senha` redefine a senha de uma conta pelo e-mail, encerrando as sessões dela e registrando a ação na auditoria.
- `GET /api/admin/contas` lista as contas cadastradas (`limite`, `offset`, `q`, `role=admin|customer`, `sort=recent|name|role`) e `PATCH /api/admin/contas/{id}` com `{"role":"admin"}` (ou `"customer"`) promove ou rebaixa uma conta; as mudanças de papel ficam na auditoria.
- `DELETE /api/admin/contas/{id}/sessoes` encerra todas as sessões da conta (logout forçado), também registrado na auditoria.
- `DELETE /api/admin/contas/{id}` exclui uma conta sem pedidos (409 se houver pedidos ou se for a própria conta); a auditoria preserva o nome/e-mail da conta excluída.
- `GET /api/admin/auditoria` lista as ações da equipe sobre contas com autor, conta alvo e data; aceita `limite`, `offset`, `action`, `from` e `to` (dias AAAA-MM-DD no fuso de São Paulo) e `format=csv`.
- `DELETE /api/admin/sessoes/{id}` exclui uma sessão sem pedidos (409 se houver pedidos).
- Pedidos não pagos vencem em 15 minutos e não geram ingresso. No modo atual, o cliente paga presencialmente e retira o ingresso na bilheteria.

O painel administrativo lista até 100 pedidos ativos ou pagos recentes. Use uma conta e token de produção separados dos ambientes de desenvolvimento; a aplicação não guarda o token no navegador.

## Antes de abrir ao público

- Cadastre e confira filme, horários, capacidade e assentos acessíveis; confirme os direitos de exibição e de uso de marcas e imagens antes de divulgar a programação.
- O cartaz original foi removido de `public/` e guardado em `assets/unverified/`; só o publique novamente após confirmar a licença de uso.
- Escolha o gateway antes de habilitar Pix/cartão online. O código não simula confirmação de pagamento.
- Defina e publique a política de privacidade, o contato do controlador e o prazo de retenção/exclusão de dados. A aplicação coleta nome, telefone e e-mail opcional para identificar a reserva; a retenção comercial precisa ser configurada conforme a política do cinema.
- Revise os procedimentos de conferência da meia-entrada e atendimento na entrada do evento.
- Configure cópias de segurança, monitoramento e rotação dos segredos do banco e do token administrativo.
