# Revisões SEO P0 (G-02..G-07) - parecer Growth

- **Data:** 2026-12-24T19:54Z - **Servidor:** http://localhost:3102 (isolado da QA, somente GETs read-only).
- **Método:** curl nos endpoints abaixo; JSON-LD extraído e parseado; comandos em docs/growth/SEO-REVIEW-CHECKLIST.md.
- **Sessões avaliadas:** nenhuma em /api/sessoes (total na API: 0).

| Item | Parecer | Evidência |
|---|---|---|
| G-02 SSR links | NOK | href="/sessao/ na home = 0; sessões na API = 0 |
| G-03 metadata | NOK | sessão1 title='null' descLen=null; sessão2 title='null' descLen=null; home='null'; meia='null' |
| G-04 sitemap/robots | NOK | locs=0 sessaoLocs=0 stable=true lastmods=[] robotsSitemap=false status sm/robots=0/false |
| G-05 JSON-LD Event | NOK | home (0/0 blocos válidos): nenhum Event; sessão (null): nenhum Event |
| G-06 SEO local | NOK | MovieTheater=[]; telefone no HTML=false (openingHours segue pendente do Pedro) |
| G-07 /admin noindex | NOK | meta robots='null' title='null' |

## Regressões
- home status=0 canonical='null'; sessão1 status=null.
- /entrar meta robots='null' (esperado noindex); /pagina-que-nao-existe status=0 (esperado 404).
- manifest status=0 content-type='"'.

## Conclusão
NOKs acima estão cobertos pelos tickets GT-FE-01..06 já despachados ao CEO em company/inbox/ceo/growth.md - nenhum ticket novo. Reavaliar após o Frontend entregar (GT-FE-06 primeiro). Item não testado ao vivo: sitemap com banco fora (revisar try/catch no código, GT-FE-03).
