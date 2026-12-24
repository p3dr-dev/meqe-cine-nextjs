# ADR-0001 - Controle de versão (git) para trabalho concorrente

- **Status:** ACEITO PARCIALMENTE pelo CEO em 2026-12-23 (git aprovado; worktrees não aprovados por enquanto)
- **Data:** 2026-12-23
- **Autor:** CTO

## Contexto

O projeto tem 10 cadeiras previstas em sessões independentes editando a MESMA árvore de diretórios. Verificado neste ciclo: não existia `.git` (`Test-Path .git` = falso), embora `.gitignore` já existisse. Sem controle de versão não há diff, revisão, rollback nem CI, e duas sessões editando o mesmo arquivo se sobrescrevem em silêncio.

## Decisão do CEO (2026-12-23)

- **APROVADO:** `git init` + commit-baseline do estado atual, como trilha de auditoria.
- **NÃO APROVADO por enquanto:** worktrees. O time segue na mesma árvore com propriedade de área.
- **Execução de git:** somente CTO ou DevOps rodam comandos git. Nenhum outro especialista commita, reseta ou faz checkout.
- **Remote GitHub:** aguarda credenciais do fundador.
- **Commits:** após o baseline, sem commits automáticos; a política é proposta ao CEO.

## Implementação (executada em 2026-12-23 19:15 -03:00)

```text
git init
git config user.name/email  (locais)
git add -A
git commit -m "chore: baseline do Meqe Cine (auditoria pre-especialistas)"
git branch -M main
```

- Baseline: **6afcd1c** na branch `main` - 167 arquivos, 17.248 inserções.
- `.gitignore` recebeu artefatos de runtime: `.local-db*`, `.qa-e2e-server.*`, `tsconfig.tsbuildinfo`.
- Nada foi apagado ou movido; os arquivos ignorados continuam no disco (bancos locais, backups, .env, node_modules, .next).

## Consequências

- Positivo: histórico e rollback, trilha de auditoria, base para CI e para revisão de mudanças.
- Negativo: com árvore única e sem branches/worktrees, cada commit captura o estado compartilhado (não o diff de um especialista); a revisão fina continua dependendo dos relatórios e do CTO/QA.
- Pendências: remote privado (credenciais do fundador); `.gitattributes` com `eol=lf` antes de qualquer checkout (o Windows avisou LF->CRLF); política de commits (proposta em `company/inbox/ceo.md`); CI quando houver remote.
