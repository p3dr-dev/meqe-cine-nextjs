# Checklist de revisão - SEO P0 (G-02..G-07)

- **Autora:** Growth/SEO
- **Uso:** revisar a entrega do Frontend contra `docs/growth/SEO-P0-SPEC.md`, sem editar código.
- **Estado em 2026-12-23T22:35Z:** não entregue. `app/sitemap.ts`, `app/robots.ts`, `app/page.tsx`, `app/admin/page.tsx`, `app/sessao/[id]/assentos/page.tsx`, `components/SiteFooter.tsx` e `components/SessionSchedule.tsx` não têm alteração posterior à auditoria (mtimes de 08/12 a 23/12 19:23, anteriores a 22:15Z).

## Preparação

- Servidor de dev já rodando em `:3000` de outra sessão: **somente GETs read-only**. Para qualquer teste com escrita, subir o próprio em `:3100+` e encerrar ao final (regra do CEO no inbox).
- Coletar 2 ids de sessão: `(Invoke-RestMethod http://localhost:3000/api/sessoes).screenings | Select-Object -First 2 id`.

## G-02 - Programação SSR com links

```powershell
$home = (Invoke-WebRequest http://localhost:3000/ -UseBasicParsing).Content
$sessoes = (Invoke-RestMethod http://localhost:3000/api/sessoes).screenings.Count
([regex]::Matches($home, 'href="/sessao/')).Count  # deve ser >= $sessoes
```

- [ ] Contagem de links ≥ sessões futuras abertas.
- [ ] Nenhum `fetch('/api/sessoes')` duplicado no primeiro render.
- [ ] Home abre com JS desabilitado (modo leitor/DevTools) e mostra a programação.
- [ ] Sem erro de hidratação no console.

## G-03 - Metadata de descoberta

```powershell
foreach ($id in $ids) {
  $h = (Invoke-WebRequest "http://localhost:3000/sessao/$id/assentos" -UseBasicParsing).Content
  [regex]::Match($h, '<title>(.*?)</title>').Groups[1].Value
  [regex]::Match($h, '<meta name="description" content="([^"]*)"').Groups[1].Value
}
```

- [ ] Dois títulos diferentes; dois descriptions diferentes.
- [ ] Título ≤60 caracteres; description 120-155.
- [ ] Título contém filme e data/hora; description menciona Tupã e preço.
- [ ] Home e meia-entrada também atualizadas.

## G-04 - Sitemap e robots

```powershell
$sm = (Invoke-WebRequest http://localhost:3000/sitemap.xml -UseBasicParsing).Content
$sm2 = (Invoke-WebRequest http://localhost:3000/sitemap.xml -UseBasicParsing).Content
($sm -split '<url>').Count - 1                       # URLs
($sm -eq $sm2)                                      # lastmod estável
((Invoke-WebRequest http://localhost:3000/robots.txt -UseBasicParsing).Content) -match 'Sitemap:'
```

- [ ] Cada sessão futura aparece uma vez.
- [ ] Duas requisições seguidas têm o mesmo conteúdo (sem `lastmod` de agora).
- [ ] `robots.txt` declara o sitemap.
- [ ] Sitemap continua 200 com o banco fora (revisar o try/catch no código).

## G-05 - JSON-LD de evento

```powershell
$blocks = [regex]::Matches((Invoke-WebRequest http://localhost:3000/sessao/$id/assentos -UseBasicParsing).Content, '<script type="application/ld\+json"[^>]*>(.*?)</script>')
foreach ($b in $blocks) { $b.Groups[1].Value | ConvertFrom-Json | ConvertTo-Json -Depth 8 }
```

- [ ] Cada bloco é JSON válido.
- [ ] `Event` da home e da sessão tem `image`, `eventStatus`, `eventAttendanceMode`, `offers`.
- [ ] Validar em `https://validator.schema.org/` (manual) sem erros.

## G-06 - SEO local

- [ ] `MovieTheater` tem `telephone`, `priceRange` e `image`.
- [ ] Rodapé mostra o telefone no mesmo formato do JSON-LD.
- [ ] Nenhum `openingHoursSpecification` inventado (só com dado confirmado pelo Pedro).

## G-07 - `/admin`

```powershell
((Invoke-WebRequest http://localhost:3000/admin -UseBasicParsing).Content) -match 'name="robots" content="noindex'
```

- [ ] Retorna `True`.
- [ ] `/admin` não aparece no sitemap.

## Regressões obrigatórias

- [ ] `npm run lint` e `npm test` verdes.
- [ ] `/entrar`, `/conta`, `/reserva/{id}`, `/sessao/{id}/ingressos` e `/sessao/{id}/checkout` continuam `noindex`.
- [ ] Canonical de home e das 2 sessões continua correto (200).
- [ ] `/pagina-que-nao-existe` continua 404.
- [ ] `npm run test:responsive` sem overflow.

## Parecer

Para cada item: **OK** / **NOK (evidência)** / **N/A**. Um único NOK em G-02..G-07 devolve a spec ao Frontend com o comando e a saída que comprovam o problema. Registrar o parecer em `company/growth/REVIEWS.md` e no relatório.
