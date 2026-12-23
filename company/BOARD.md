# Board - Meqe Cine Digital

## Norte
Ser a melhor experiência de reserva de cinema do Brasil e um negócio lucrativo.

## Prioridades do trimestre (CEO, 23/12/2026)
- P0 - Confiança: suíte verde (lint, unit, e2e, offline), zero bug crítico conhecido.
- P0 - Segurança: auth de cliente e admin, sessão, rate limit, pagamentos e dados auditados.
- P1 - Experiência de reserva: jornada completa, PWA, acessibilidade, mobile, performance.
- P1 - Operação: admin, relatórios, backup/restore, deploy.
- P2 - Crescimento: SEO, conteúdo, conversão, retenção.
- P2 - Engenharia: dívida técnica, observabilidade, documentação.

## Decisões
- 23/12/2026: aprovado git init + commit-baseline como trilha de auditoria (sem worktrees; só CTO/DevOps rodam git). Porta 3000 é processo externo protegido: ninguém mata/reinicia; testes próprios usam 3100+.
- 23/12/2026: empresa fundada. Modelo: CEO único + especialistas em sessões independentes. Proibido subagente como funcionário.
- 23/12/2026: contratação inicial de 7 cadeiras. Expansão conforme relatórios.
- 23/12/2026: evidência de cobertura completa de engenharia (7 sessões ativas, nenhum conflito de arquivo, nenhum relatório ainda) e lacunas de crescimento/operação/dados. Decisão: expandir de 7 para 10 cadeiras com Growth/SEO, DevOps/SRE e Dados/Analytics. Ownership atualizado no CHARTER. As novas cadeiras começam em ciclo de auditoria, sem edição de código.