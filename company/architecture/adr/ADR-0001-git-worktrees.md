# ADR-0001 - Controle de versão e worktrees para trabalho concorrente

- **Status:** Proposto (requer aprovacao do CEO/fundador - muda o workspace global)
- **Data:** 2026-12-23
- **Autor:** CTO

## Contexto

O projeto tem 7 especialistas em sessoes independentes editando a MESMA arvore de diretorios. Verificado neste ciclo: nao existe `.git` no projeto (`Test-Path .git` = falso), embora `.gitignore` ja exista cobrindo node_modules, .next, .next-pglite, .local-db, .env* e backups. Sem controle de versao nao ha diff, revisao, rollback, blame nem CI; duas sessoes editando o mesmo arquivo se sobrescrevem em silencio. Tambem nao ha isolamento de `.next`/`.local-db`/porta entre especialistas.

## Decisao proposta

1. `git init` na raiz do projeto e commit-base do estado atual.
2. Remote privado (GitHub) para backup e CI.
3. Trunk = `main`; uma branch por especialista; merge somente com lint + tsc + unit verdes (portao CTO/QA).
4. Worktree por especialista apenas para trabalho pesado paralelo (Frontend/Backend/QA), cada um com porta e `DATABASE_URL` proprias; node_modules compartilhado por junction no Windows ou reinstalado.
5. Reserva de numeros de migracao e de portas registrada em `company/architecture/LOCKS.md` (a criar).

## Consequencias

- Positivo: historico e rollback, revisao de diffs, CI, isolamento de build/servidor, paralelismo seguro.
- Negativo: custo de disco por worktree, complexidade operacional no Windows, disciplina de commits.
- Alternativa rejeitada: continuar sem git e confiar so em propriedade de arquivos - nao comprova "diffs pequenos e verificados" e nao evita sobrescrita.

## Implementacao (apos aprovacao)

```powershell
git init
git add -A
git commit -m "chore: baseline do Meqe Cine"
git branch -M main
git remote add origin <URL-privada>
git push -u origin main
```

Depois: proteger `main`, configurar CI (lint + tsc + unit) e criar worktrees por area.
