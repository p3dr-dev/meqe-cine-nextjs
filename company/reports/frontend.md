# Relatório · Engenheiro(a) Frontend

## 2026-12-23 19:11 · Acessibilidade: atalho "Pular para o conteúdo" no site público
- Feito: adicionei o skip link (WCAG 2.4.1 Bypass Blocks) como primeiro elemento focável do SiteHeader e `id="conteudo" tabIndex={-1}` em todas as <main> públicas (11 páginas + 4 loading.tsx). O admin já tinha seus próprios skip links e ficou intacto.
- Evidência: `npm run lint` exit 0; `npx tsc --noEmit` exit 0; no dev server do projeto (porta 3000) GET /meia-entrada devolve primeiro <a> = `<a class="skip-link" href="#conteudo">` antes do <header> e `<main class="wrap" id="conteudo" tabindex="-1">`; /entrar idem. Checagem estática: 11/11 páginas com SiteHeader têm o alvo.
- Arquivos: components/SiteHeader.tsx; app/page.tsx, app/not-found.tsx; app/{conta,entrar,meia-entrada,privacidade}/page.tsx; app/reserva/page.tsx, app/reserva/[id]/{page,loading}.tsx; app/sessao/[id]/{assentos,ingressos,checkout}/{page,loading}.tsx
- Bloqueio: nenhum.
- Próximo: performance de navegação (âncoras internas viram next/link) com verificação de transição client-side.
