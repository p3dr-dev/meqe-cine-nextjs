# Growth/SEO - Relatório de ciclos
## 2026-12-24T19:54Z - Ciclo 2: reauditoria do HTML servido (QA :3102)
- Feito: GETs read-only no servidor isolado da QA (http://localhost:3102) - home, 2 sessões, sitemap x2, robots, /admin, /meia-entrada, /entrar, 404, manifest; parecer G-02..G-07 com OK/NOK por evidência. Sem edição de produto.
- Evidência: home href /sessao/=0 (API sessões=0); títulos sessão1='null' sessão2='null'; sitemap locs=0 sessaoLocs=0 estável=true; robots Sitemap:=false; Event home nenhum Event; MovieTheater []; /admin robots='null'; 404=0.
- Arquivos: company/growth/REVIEWS.md (parecer), company/reports/growth.md, company/inbox/ceo/growth.md (nota).
- Bloqueio: nenhum para a auditoria; openingHours (G-06 completo) e GSC/GBP seguem com o Pedro; sitemap-com-banco-fora só por revisão de código.
- Próximo: reavaliar G-02..G-07 após GT-FE-*; medir baseline E-00 quando GT-FE-07/GT-BE-01 entrarem.

## 2026-12-24T19:53Z - Ciclo 1 (recontratação): tickets por área + reauditoria estática
- Feito: specs G-01/G-02..G-07 viraram tickets GT-FE-01..07, GT-BE-01, GT-DA-01/02 (+GT-QA-01/GT-SEC-01) com dono, arquivos, aceite verificável e ordem; EXPERIMENTS.md ganhou status (E-00 destravado). Nenhum código de produto editado.
- Evidência: app/api = admin/auth/minhas-reservas/pedidos/sessoes (sem rota eventos); grep growth_events|api/eventos|sendBeacon em app/components/lib = 0; app/sitemap.ts síncrono, 4 URLs, lastModified=now; app/robots.ts sem sitemap:; app/admin/page.tsx sem metadata; sessão com title fixo; home sem links SSR para sessão (só poster cards p/ #sessoes + SessionSchedule client fetch); Event da home sem offers/image. Decisão G-01 first-party aprovada 2026-12-23 (EVENT-CONTRACT).
- Arquivos: company/inbox/ceo/growth.md (tickets), company/growth/EXPERIMENTS.md, company/reports/growth.md.
- Bloqueio: reauditoria do HTML servido aguarda servidor isolado da QA - netstat sem listener 3100-3199 em 2026-12-24T19:53Z; QA sem relatório publicado. Pedro: horário oficial, GSC/Bing/GBP.
- Próximo: com despachos do CEO e porta 3102+ da QA publicada, rodar SEO-REVIEW-CHECKLIST no HTML servido e abrir company/growth/REVIEWS.md; cobrar baseline 7d antes de E-01..E-03.


## 2026-12-23T22:30Z - Ciclo 3: reverificação ao vivo
- Feito: rechecagem do HTML servido após a recuperação do servidor de dev; OG e manifest confirmados.
- Evidência: home 200; `href="/sessao/` = 0; "Carregando sessões" presente e `session-btn` ausente (a programação visível vem só do JS, embora `poster-card` SSR exista); `/manifest.webmanifest` 200 `application/manifest+json`; `/opengraph-image` 200 `image/png`.
- Arquivos: `company/growth/AUDIT.md` (nota de reverificação), `company/inbox/ceo/growth.md`
- Bloqueio: nenhum.
- Próximo: acompanhar a aplicação das specs e medir quando G-01 existir.
## 2026-12-23T22:25Z - Ciclo 2: specs de medição e SEO P0
- Feito: specs de G-01 (medição first-party) e G-02..G-07 (SEO P0) prontas para Frontend/Backend/Dados.
- Evidência: contrato de eventos, allowlist sem PII, tabela `cinema_growth_events` e aceites por achado com comandos de verificação.
- Arquivos: `docs/growth/MEASUREMENT-SPEC.md`, `docs/growth/SEO-P0-SPEC.md`, `company/growth/AUDIT.md`, `company/growth/EXPERIMENTS.md`
- Bloqueio: implementação depende do CEO distribuir e de decisões (analytics próprio x Vercel; GSC/GBP do Pedro).
- Próximo: revisar as páginas de sessão quando o Frontend aplicar e reauditar o sitemap.

## 2026-12-23T22:15Z - Ciclo 1: auditoria de SEO, funil e medição
- Feito: auditoria completa (SEO técnico, conteúdo, funil, retenção, medição); nenhum código alterado.
- Evidência: home com 1 h1 e 0 `href="/sessao/` no HTML servido (links só no RSC/JS); `/robots.txt` sem Sitemap; `/sitemap.xml` com 4 URLs e lastmod = agora; `/sessao/.../assentos` com title genérico e description herdada; `/admin` sem noindex; Event da home sem image/offers; zero analytics no código e nenhuma tabela de eventos.
- Arquivos: `company/growth/AUDIT.md`, `company/growth/EXPERIMENTS.md`
- Bloqueio: nenhum; Search Console/Google Business Profile dependem do Pedro.
- Próximo: specs G-01/G-02/G-03 e proposta ao CEO.
