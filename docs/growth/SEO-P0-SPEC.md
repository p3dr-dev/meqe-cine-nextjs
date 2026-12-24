# Spec SEO P0 - Meqe Cine

- **Autor:** Growth/SEO
- **Status:** proposta para CEO; execução do Frontend
- **Escopo:** G-02, G-03, G-04, G-05, G-06, G-07 de `company/growth/AUDIT.md`
- **Regra:** diffs pequenos e verificáveis; nenhum arquivo de `lib/`/`database/` muda, exceto onde indicado.

## G-02 - Programação SSR com links reais

- **Arquivo:** `app/page.tsx` (e `components/SessionSchedule.tsx` só se for reaproveitado).
- **Mudança:** os `screenings` já buscados na página são renderizados no servidor como lista com data, título e horário, cada horário um `<a href={'/sessao/' + screening.id + '/assentos'}>`. O componente cliente deixa de ser a única fonte da lista; se continuar, recebe `initialScreenings` por prop e não busca de novo no primeiro render.
- **Aceite:**
  - `(Invoke-WebRequest 'http://localhost:3000/' -UseBasicParsing).Content` contém `href="/sessao/` para cada sessão futura aberta.
  - Home funciona com JS desabilitado.
  - Nenhum erro de hidratação no console.

## G-03 - Metadata de descoberta

- **Arquivos:** `app/sessao/[id]/assentos/page.tsx`, `app/layout.tsx`, `app/meia-entrada/page.tsx`.
- **Mudança:**
  - Sessão: `title` = `'{filme} · {dd/mm HH:mm} | Meqe Cine'` (truncar o filme para caber em 60); `description` = `'Sessão de {filme} em Tupã – SP, {data por extenso}. Escolha assentos e garanta sua pré-reserva. Inteira R$ 40 · Meia R$ 20.'` (120-155); `openGraph` com o mesmo título e descrição.
  - Home: `title` = `'Meqe Cine Tupã | Programação, ingressos e meia-entrada'`.
  - Meia-entrada: `'Meia-entrada em Tupã | Meqe Cine'`.
- **Aceite:** duas sessões distintas têm `<title>` e `<meta name="description">` distintos; home e sessão também.

## G-04 - Sitemap e robots

- **Arquivos:** `app/sitemap.ts`, `app/robots.ts`.
- **Mudança:**
  - `sitemap()` vira `async`: URLs fixas (`/`, `/meia-entrada`, `/privacidade`, `/reserva`) + todas as sessões futuras abertas via `getUpcomingScreenings()`; `try/catch` retornando só as fixas se o banco falhar; sem `lastModified` falso (omitir ou usar a data real quando existir).
  - `export const dynamic = 'force-dynamic'` no sitemap para não tentar acessar o banco no build.
  - `robots()` inclui `sitemap: base + '/sitemap.xml'`.
- **Aceite:** sitemap contém cada sessão futura uma vez; duas requisições seguidas têm os mesmos `lastmod` (ou nenhum); `/robots.txt` contém `Sitemap:`; sitemap responde 200 com o banco fora.

## G-05 - JSON-LD de evento

- **Arquivos:** `app/page.tsx` (ItemList), `app/sessao/[id]/assentos/page.tsx`.
- **Mudança:** em cada `Event`: `image` (URL absoluta de `/opengraph-image`), `eventStatus`, `eventAttendanceMode`, `offers` (price `40.00`, `BRL`, `url`, `availability: InStock`) e `organizer` (`MovieTheater`). Na sessão, adicionar `image`.
- **Aceite:** Schema Markup Validator sem erros para `Event` na home e na sessão; nenhum bloco com `</script>` quebrado.

## G-06 - SEO local

- **Arquivos:** `app/layout.tsx`, `components/SiteFooter.tsx`.
- **Mudança:** `MovieTheater` ganha `telephone: '+55-14-3441-5632'`, `priceRange: 'R$ 20–40'`, `image` (logo absoluta), `hasMap` se houver link; `openingHoursSpecification` **só** quando Pedro confirmar o horário. Rodapé mostra o telefone junto do endereço, no mesmo formato.
- **Aceite:** telefone idêntico no rodapé e no JSON-LD; validador sem erros; nenhum horário inventado.

## G-07 - `/admin` noindex

- **Arquivo:** `app/admin/page.tsx`.
- **Mudança:** `export const metadata = { title: 'Área da equipe | Meqe Cine', robots: { index: false, follow: false } }`.
- **Aceite:** `GET /admin` contém `<meta name="robots" content="noindex, nofollow">`.

## Verificação final

- `npm run lint` e `npm test`.
- `npm run test:responsive` com o servidor em execução.
- Checklist manual: `/`, `/meia-entrada`, `/privacidade`, `/reserva`, `/admin` e 2 sessões distintas.
- Registrar antes/depois no relatório de Growth.
