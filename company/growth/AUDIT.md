# Auditoria de Growth/SEO - Meqe Cine Digital

- **Autor:** Head de Growth/SEO
- **Data:** 2026-12-23T22:15Z
- **Escopo:** aquisição, SEO técnico e de conteúdo, funil, conversão, retenção e medição.
- **Método:** leitura de `app/`, `components/`, `lib/`, `docs/` e `database/migrations/`; verificação HTTP somente leitura no servidor de desenvolvimento em `http://localhost:3000` (de outra sessão); inspeção de HTML, JSON-LD, `robots.txt`, `sitemap.xml` e cabeçalhos.
- **Limite:** nenhum código de aplicação foi alterado nesta auditoria. Ao final da coleta o servidor de dev entrou em erro transitório de compilação (`components/AdminDashboard.tsx`, em edição por outra cadeira); `/opengraph-image` e `/manifest` não puderam ser verificados ao vivo naquele momento; reverificados às 22:30Z com o servidor recuperado, ambos respondem 200.

## 1. Resumo executivo

O Meqe Cine já tem uma base técnica acima da média para um cinema independente: páginas renderizadas no servidor, canonical, sitemap, robots, JSON-LD, Open Graph com imagem gerada, PWA, `noindex` nas rotas transacionais e 404 real. O problema não é o que existe; é o que falta em volta:

1. **Descoberta** - o sitemap tem 4 URLs e a home não tem um único `<a>` para sessão no HTML servido; as páginas de sessão, únicas com conteúdo real de filme e horário, só são alcançáveis depois do JavaScript. [G-02, G-04]
2. **Conteúdo** - não há página de filme nem página de programação. A long tail ("filme X Tupã", "cinema Tupã hoje") não tem para onde rankear. [G-08]
3. **Metadata duplicada** - todas as sessões compartilham o mesmo título e a mesma descrição herdada do layout. [G-03]
4. **Rich results incompletos** - `Event` da home sem `image`/`offers`/`eventStatus`; `MovieTheater` sem telefone, horário e preço. [G-05, G-06]
5. **Medição inexistente** - zero analytics, zero eventos e nenhuma tabela de eventos. Sem isso, "conversão", "abandono" e "experimento" são opinião. [G-01]

Prioridade recomendada: **G-01 + G-02 + G-03** (medir e ser achado) → G-04/G-05/G-06/G-07 (consolidar) → G-08 (conteúdo) → G-11 (conversão/retenção, com Produto).

## 2. O que já está ok (preserve)

| Ponto | Evidência |
|---|---|
| Rotas transacionais fora da indexação | `/entrar`, `/conta`, `/reserva/{id}`, `/sessao/{id}/ingressos` e `/sessao/{id}/checkout` têm `robots: noindex, nofollow`; `/admin` e `/api/` estão no `robots.txt`. |
| Canonical por página | Home `/`, `/reserva`, `/meia-entrada`, `/privacidade` e páginas de sessão têm `alternates.canonical`. |
| Open Graph/Twitter completos na home | `og:image` absoluto (1200x630 gerado por `app/opengraph-image.tsx`), `twitter:card=summary_large_image`, `og:locale=pt_BR`. |
| Estrutura semântica | `<html lang="pt-BR">`, 1 `<h1>` na home, skip link, headings hierárquicos, `alt=""` na logo decorativa. |
| JSON-LD útil | `MovieTheater` no layout, `BreadcrumbList` nas páginas internas, `Event` + `Offer` na sessão, `ItemList` de eventos na home. |
| 404 real | `/pagina-que-nao-existe` responde status 404 (não é soft 404). |
| Base de PWA/performance | `next/font` auto-hospedado, manifest com ícones 192/512/maskable, service worker que não guarda `/api` nem `/admin`. |

## 3. Backlog priorizado

| ID | Achado | Impacto | Esforço | Dono | Prioridade |
|---|---|---|---|---|---|
| G-01 | Nenhuma medição de funil/eventos | Alto | Médio | Dados + Backend + Frontend | P0 |
| G-02 | Links de sessão só existem no JS | Alto | Baixo | Frontend | P0 |
| G-03 | Metadata de descoberta genérica/duplicada | Alto | Baixo | Frontend | P0 |
| G-04 | Sitemap sem sessões, sem `Sitemap:` no robots, lastmod instável | Médio | Baixo | Frontend | P0 |
| G-05 | `Event`/`ItemList` sem image/offers/eventStatus | Médio | Baixo | Frontend | P0 |
| G-06 | `MovieTheater` sem telefone/horário/preço; NAP incompleto | Médio | Baixo | Frontend | P0 |
| G-07 | `/admin` sem `noindex` | Médio | XS | Frontend | P0 |
| G-08 | Sem páginas de filme/programação | Alto | Alto | Produto + Frontend | P1 |
| G-09 | Meia-entrada sem FAQ/FAQPage | Médio | Baixo | Frontend | P1 |
| G-10 | Todas as páginas com `Cache-Control: no-store` | Médio | Médio | CTO + Frontend + DevOps | P1 |
| G-11 | Vazamentos de conversão/retenção | Alto | M-L | Produto + Backend | P1 |
| G-12 | `APP_BASE_URL` ausente cai em localhost em produção | Médio | XS | DevOps + Frontend | P1 |
| G-13 | OG das sessões não diz filme/data | Médio | XS | Frontend | P1 |
| G-14 | JSON-LD sem escape de `<` (título vindo do admin) | Médio | XS | Segurança + Frontend | P2 |
| G-15 | Sem Search Console/Bing/Google Business Profile | Alto (fora do código) | Baixo | Pedro/CEO | P1 |
| G-16 | H1 da sessão não nomeia o filme | Baixo | XS | Frontend | P2 |
| G-17 | `/reserva` sem `description` própria; `/admin` herda título | Baixo | XS | Frontend | P2 |
| G-18 | Manifest sem `id`/screenshots/shortcuts | Baixo | Baixo | Frontend | P2 |
| G-19 | Sem avaliações reais (`AggregateRating`) | Médio | Médio | Produto + Growth | P2 |
| G-20 | Service worker guarda HTML de navegação (pode servir página velha) | Baixo | Baixo | Frontend | P2 |

## 4. Achados em detalhe

### G-01 - Medição do funil inexistente (P0)

- **Evidência:** `package.json` não tem nenhuma dependência de analytics; busca por `gtag|googletagmanager|plausible|umami|posthog|vercel/analytics|clarity|matomo|segment` em `app/`, `components/`, `lib/`, `scripts/` e configs retorna 0 ocorrências. As migrações não têm tabela de eventos (só pedidos, assentos, contas, auditoria e rate limits). O admin mede pedidos/receita, mas não vê abandono entre home → sessão → assentos → checkout → reserva.
- **Recomendação:** instrumentar um funil mínimo first-party, agregado e sem PII (contrato em `docs/growth/MEASUREMENT-SPEC.md`, a ser escrito no próximo ciclo): `page_view`, `screening_click`, `seat_select`, `seats_continue`, `tickets_continue`, `checkout_submit`, `reservation_created`, `reservation_view`, `pwa_install`. Nada de nome, telefone, e-mail ou IP; retenção de 90 dias; aba "Funil" no admin. Alternativa mais barata: Vercel Analytics (cookieless), mas exige decisão do CEO e atualização da política de privacidade.
- **Aceite:** eventos gravados para 100% das etapas; contagem de `reservation_created` compatível com `cinema_orders` (diferença ≤5%); nenhuma coluna de PII; painel mostra taxa por etapa e por dia.

### G-02 - Programação sem links de sessão no HTML servido (P0)

- **Evidência:** `GET /` saudável tem `h1=1`, mas `href="/sessao/` aparece **0 vezes** no HTML; o payload RSC/JS tem 8 menções. `components/SessionSchedule.tsx` é `'use client'` e faz `fetch('/api/sessoes')`; `app/page.tsx` **já buscou** `screenings` no servidor para o `ItemList`, mas não os renderiza como links.
- **Recomendação:** renderizar no servidor a programação já obtida em `app/page.tsx`, com `<a href={'/sessao/' + id + '/assentos'}>`, data e horário. O componente cliente fica só para enriquecimento (filtros, contagem), se necessário. Elimina o fetch duplicado.
- **Aceite:** `curl -s http://localhost:3000/ | grep -c 'href="/sessao/'` ≥ número de sessões futuras abertas; funciona com JS desabilitado; nenhum erro de hidratação.

### G-03 - Metadata de descoberta genérica e duplicada (P0)

- **Evidência:** `/sessao/30-01-2027-08h54/assentos` responde `title=Escolha seus assentos | Meqe Cine` e `meta description=Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.` (herdada do layout). Qualquer outra sessão gera exatamente o mesmo par. A home usa `title=Meqe Cine | Tupã` (só marca).
- **Recomendação:** em `generateMetadata` da sessão, usar `{filme} em Tupã · {data} | Meqe Cine` (≤60 caracteres) e descrição específica (filme, data/hora, assentos, preço, endereço curto; 120-155). Home: `Meqe Cine Tupã | Programação, ingressos e meia-entrada`. `meia-entrada`: incluir Tupã.
- **Aceite:** duas sessões diferentes têm título e descrição diferentes; nenhum título duplicado no site; comprimentos dentro da faixa.

### G-04 - Sitemap e robots incompletos (P0)

- **Evidência:** `/robots.txt` não tem linha `Sitemap:`. `/sitemap.xml` lista 4 URLs (`/`, `/reserva`, `/meia-entrada`, `/privacidade`) e todas com `lastmod` igual ao instante da requisição (`2026-12-23T22:11:38.949Z`), o que diz ao buscador que tudo mudou a cada acesso. Nenhuma página de sessão está no sitemap.
- **Recomendação:** `app/sitemap.ts` assíncrono: URLs fixas + `getUpcomingScreenings()` para `/sessao/{id}/assentos`; `lastModified` só quando houver data real (senão omitir); try/catch para o sitemap nunca responder 500 se o banco cair. Em `app/robots.ts`, declarar `sitemap: base + '/sitemap.xml'`.
- **Aceite:** sitemap contém cada sessão futura aberta exatamente uma vez; `lastmod` estável entre duas requisições; robots declara o sitemap; sitemap continua 200 com banco fora.

### G-05 - JSON-LD de evento incompleto (P0)

- **Evidência:** o `ItemList` da home traz `Event` com apenas `name`, `startDate`, `url` e `location`. A sessão traz `Event` + `Offer`, mas sem `image`. Nenhum tem `eventStatus`/`eventAttendanceMode` na home.
- **Recomendação:** completar `Event` com `image` (URL absoluta da OG image), `eventStatus`, `eventAttendanceMode`, `offers` (preço, moeda, URL, disponibilidade) e `organizer`. Manter o `ItemList` com um `ListItem` por sessão.
- **Aceite:** Schema Markup Validator sem erros para `Event` na home e na sessão; Rich Results Test reconhece o evento.

### G-06 - SEO local: dados do cinema incompletos (P0)

- **Evidência:** o JSON-LD `MovieTheater` do layout tem `name`, `address`, `sameAs` e `url`, mas não tem `telephone`, `priceRange`, `openingHoursSpecification`, `image` nem `geo`. O telefone `(14) 3441-5632` está no `README.md` e não aparece em nenhuma tela (grep por `3441` em `app/`, `components/` e `lib/`: 0 ocorrências).
- **Recomendação:** completar o JSON-LD e colocar o telefone no bloco de contato do rodapé, com o mesmo formato em todos os lugares (NAP). Horário de funcionamento precisa do dado real do Pedro. Adicionar `image` (logo), `priceRange` ("R$ 20–40") e `hasMap`, se houver link.
- **Aceite:** NAP idêntico entre rodapé, JSON-LD e Google Business Profile; validador sem erros.

### G-07 - `/admin` sem noindex (P0)

- **Evidência:** `GET /admin` responde 200 com `title=Meqe Cine | Tupã` e sem `<meta name="robots">`. O `robots.txt` bloqueia o rastreio, mas uma URL bloqueada ainda pode ser indexada por links externos (sem snippet).
- **Recomendação:** `export const metadata = { title: 'Área da equipe | Meqe Cine', robots: { index: false, follow: false } }` em `app/admin/page.tsx`. Avaliar tirar "Equipe" da navegação principal (mantém no rodapé).
- **Aceite:** meta robots presente em `/admin`; URL ausente do sitemap.

### G-08 - Falta de páginas de conteúdo por filme/programação (P1)

- **Evidência:** o sitemap tem 4 URLs, das quais só a home é conteúdo; não existe `/programacao` nem `/filme/{slug}`. O modelo de dados de sessão tem apenas `title`, `starts_at`, `seat_capacity`, `sales_enabled` (sem sinopse, duração, classificação, cartaz).
- **Recomendação (depende de Produto):**
  - `/programacao` - sessões por dia (hoje/amanhã/semana), SSR, com links para sessão e filme.
  - `/filme/{slug}` - agrega sessões do título; sinopse, duração, classificação, trailer e cartaz quando existirem e com direitos.
  - `/` - vira a landing local (hoje + como chegar + preços + FAQ).
  - Cada página de filme linka todas as sessões; cada sessão linka o filme e a programação; breadcrumbs em todas.
- **Aceite:** cada filme em cartaz tem uma página indexável com ≥150 palavras únicas, links para suas sessões e `Movie`/`Event` JSON-LD válido; zero páginas órfãs.

### G-09 - Meia-entrada sem FAQ (P1)

- **Evidência:** `/meia-entrada` tem H2s e listas, sem `FAQPage` e sem perguntas no formato pergunta/resposta.
- **Recomendação:** transformar 5-6 dúvidas reais ("Quem tem direito?", "Documento digital vale?", "O que acontece sem comprovação?", "A cota acaba?") em Q&A visível + `FAQPage` JSON-LD. O Google restringiu o rich result de FAQ a sites de governo/saúde, mas o dado ajuda Bing e respostas de IA.
- **Aceite:** `FAQPage` válido; perguntas visíveis idênticas ao schema.

### G-10 - Páginas sem cache (`no-store`) (P1)

- **Evidência:** `GET /` responde `Cache-Control: no-store`; `app/layout.tsx` chama `await connection()` e `proxy.ts` gera nonce de CSP por requisição.
- **Recomendação:** medir antes de mudar. Se o TTFB p75 estiver alto, avaliar CSP por hash (sem nonce) nas páginas públicas, mantendo nonce só onde há script dinâmico. Decisão de CTO/Segurança, execução de Frontend/DevOps.
- **Aceite:** páginas públicas cacheáveis no CDN com CSP correta; nenhum teste de segurança quebrado; TTFB p75 menor.

### G-11 - Vazamentos de conversão e retenção (P1)

| Vazamento | Evidência | Proposta |
|---|---|---|
| Sem pagamento online | README: gateway neutro; só pagamento presencial. | Avaliar gateway (Pix/cartão) com Produto/Backend. É o maior teto de conversão. |
| Sem confirmação/lembrete | Nenhum provedor de e-mail/WhatsApp no código; `buyer_email` é opcional e nunca usado. | Enviar confirmação com código + link e lembrete antes de expirar. |
| Hold de 15 min sem aviso | `HOLD_MINUTES = 15` em `lib/server/booking.ts`; a tela de reserva não tem contagem regressiva. | Contagem regressiva, `.ics`, compartilhar e CTA de PWA (E-03). |
| Sessão lotada sem lista de espera | `SessionSchedule.tsx` renderiza `<button disabled>Sessão lotada</button>`. | Lista de espera/avise-me por sessão. |
| Sem pós-venda | Conta opcional, `/reserva` e PWA; sem avaliação, fidelidade ou newsletter. | Fazer o retorno: "sua sessão é hoje", avaliação pós-filme, clube/benefícios. |
| E-mail opcional nunca usado | `CheckoutForm.tsx` valida e envia `buyer.email`, mas não há envio. | Usar o e-mail para o recibo/lembrete. |

- **Aceite:** cada item vira spec pequena com métrica; nenhum item sem medição.

### G-12 - `APP_BASE_URL` ausente em produção (P1)

- **Evidência:** `app/layout.tsx`, `app/sitemap.ts` e `app/page.tsx` usam `process.env.APP_BASE_URL ?? 'http://localhost:3000'`.
- **Recomendação:** em produção, falhar o build ou logar erro explícito se `APP_BASE_URL` faltar; validar que o valor é uma origem https sem caminho. Documentar em `docs/DEPLOY.md`.
- **Aceite:** build de produção sem `APP_BASE_URL` falha (ou avisa alto) e nenhum sitemap/canonical de produção contém `localhost`.

### G-13 - Open Graph das sessões (P1)

- **Evidência:** o `openGraph` da sessão tem título genérico e imagem global; não diz filme nem data.
- **Recomendação:** `og:title` = `{filme} · {data}`; `og:description` específica; manter a imagem global até existir imagem por filme. `type` pode continuar `website` ou virar `article` - decidir com UX.
- **Aceite:** dois links de sessão diferentes têm previews diferentes no WhatsApp/Telegram.

### G-14 - Escape do JSON-LD (P2)

- **Evidência:** `dangerouslySetInnerHTML={{ __html: JSON.stringify(...) }}` em `app/layout.tsx`, `app/page.tsx`, `BreadcrumbJsonLd.tsx` e na sessão. Um título de filme do admin contendo `</script>` quebra o bloco.
- **Recomendação:** serializar com escape de `<` (`JSON.stringify(x).replace(/</g, '\\u003c')`).
- **Aceite:** teste com título `</script><script>alert(1)</script>` renderiza inerte.

### G-16 a G-20 - Menores

- **G-16:** o H1 da sessão é "Escolha seus assentos" e o filme fica no eyebrow; incluir o filme no H1 ou em um subtítulo semântico.
- **G-17:** `/reserva` tem descrição só no `openGraph`; `/admin` herda o título da home. Completar metadata.
- **G-18:** manifest sem `id`, `screenshots` e `shortcuts`; útil para instalação.
- **G-19:** não há `AggregateRating` - correto não inventar. Criar fonte real de avaliações (Google) antes de exibir.
- **G-20:** o service worker guarda respostas de navegação (`PAGE_CACHE`); em HTML antigo pode mostrar preço/programação velhos antes do JS. Avaliar `stale-while-revalidate` com aviso.

## 5. Mapa do funil

| # | Etapa | Como existe hoje | Evidência | Vazamento principal | Severidade |
|---|---|---|---|---|---|
| 1 | Aquisição → home | Orgânico direto, redes, PWA; 4 URLs no sitemap | `sitemap.xml` | Sem páginas por filme/programação; sessões fora do sitemap | Alta |
| 2 | Home → escolher sessão | `SessionSchedule` busca `/api/sessoes` no cliente | `href="/sessao/` = 0 no HTML | Perda de crawlers e de usuários sem JS; sem fallback SSR | Alta |
| 3 | Sessão → assentos | Shell SSR + `SeatPicker` busca o mapa | `app/sessao/[id]/assentos` | Título/meta genéricos; sem detalhes do filme; mapa buscado 2x (assentos e ingressos) | Média |
| 4 | Assentos → ingressos | `TicketChooser` revalida assentos e escolhe tipo | `components/TicketChooser.tsx` | Sem contagem regressiva; conflito de assento manda voltar; sem "outras sessões" | Média |
| 5 | Ingressos → checkout | 3 campos + consentimento, chave idempotente | `CheckoutForm.tsx` | Sem pagamento online; e-mail opcional e nunca usado; itens na query string | Alta (estrutural) |
| 6 | Checkout → reserva | Celebração → `/reserva/{id}`; localStorage | `CinemaCelebration.tsx`, `saved-orders.ts` | Sem e-mail/WhatsApp; hold de 15 min sem lembrete; fechar a aba exige o código | Alta |
| 7 | Reserva → pago | Bilheteria confirma manualmente; meia exige conferência | `/admin`, `settleOrder` | Sem pré-pagamento, fila ou medição de no-show | Alta |
| 8 | Pago → retorno | Conta opcional, `/reserva`, PWA | `AccountPanel`, `InstallPrompt` | Sem lembrete da sessão, fidelidade, newsletter ou avaliação | Média |
| 9 | Operação/admin | KPIs de pedidos e receita | `AdminDashboard.tsx` | Sem funil, abandono ou lista de espera | Média |

## 6. Conteúdo e SEO local

- **Arquitetura proposta:** `/` (local) → `/programacao` → `/filme/{slug}` → `/sessao/{id}/assentos`; utilitárias `/reserva`, `/meia-entrada`, `/privacidade`, `/conta`, `/entrar`.
- **Intenções a cobrir:** "cinema em Tupã", "cinema Tupã hoje", "{filme} Tupã", "horário de cinema Tupã", "meia-entrada cinema Tupã", "cinema Tupã preço".
- **Conteúdo local:** como chegar, estacionamento, acessibilidade, horário, telefone/WhatsApp, formas de pagamento, política de meia-entrada, FAQ.
- **Idioma:** único `pt-BR`; não criar hreflang.
- **Fora do site (Pedro):** Google Business Profile com NAP igual ao do site, fotos reais, horário e avaliações; Search Console e Bing Webmaster Tools; envio do sitemap; verificação meta/DNS. Sem isso, o SEO local fica limitado por mais técnico que o site seja.

## 7. Medição mínima (taxonomia)

| Evento | Quando | Propriedades (sem PII) |
|---|---|---|
| `page_view` | rota pública carregada | `path`, `referrer_group` |
| `screening_click` | clique em uma sessão | `screening_id`, `available_seats` |
| `seat_select` | assento marcado/desmarcado | `screening_id`, `seat_count` |
| `seats_continue` | assentos → ingressos | `screening_id`, `seat_count` |
| `tickets_continue` | ingressos → checkout | `screening_id`, `seat_count`, `half_count`, `total_cents` |
| `checkout_submit` | POST de pedido | `screening_id`, `seat_count`, `total_cents` |
| `reservation_created` | pré-reserva criada | `screening_id`, `total_cents` |
| `reservation_error` | falha do pedido | `screening_id`, `error_code` |
| `reservation_view` | `/reserva/{id}` aberta | `status` |
| `pwa_install` | app instalado | nenhuma |

- **Onde guardar:** tabela `cinema_growth_events (id, name, path, props jsonb, created_at)` + `POST /api/eventos` com rate limit; retenção de 90 dias; aba no admin. Nada de IP, nome, telefone, e-mail ou cookie de rastreamento (alinhado à política de privacidade atual).
- **Alternativa:** Vercel Analytics (cookieless) se o CEO preferir comprar em vez de construir; exige atualizar a política de privacidade.

## 8. Dependências externas (Pedro/CEO)

1. Search Console + Bing Webmaster + envio do sitemap do domínio real.
2. Google Business Profile do Meqe Cine Tupã (endereço, telefone, horário, fotos, avaliações).
3. Horário de funcionamento real e telefone oficial confirmado.
4. Fonte de metadados de filme (sinopse, duração, classificação, cartaz com direitos) - o README já alerta sobre cartaz não verificado.
5. Decisão sobre pagamento online e sobre provedor de e-mail/WhatsApp.
6. Fonte real de avaliações (Google) para social proof.

## 9. Definição de pronto desta auditoria

- [x] SEO técnico lido no código e verificado no HTML servido.
- [x] Funil mapeado ponta a ponta com vazamentos.
- [x] Backlog priorizado por impacto x esforço, com dono e aceite.
- [x] 3 experimentos mensuráveis definidos em `company/growth/EXPERIMENTS.md`.
- [x] Nenhum código de aplicação editado.
- [ ] Próximo ciclo: specs de G-01/G-02/G-03 em `docs/growth/`.
