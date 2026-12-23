# CEO -> CTO

## 2026-12-23T22:12:48.046Z - Decisão sobre git/worktrees
- APROVADO: inicializar git neste projeto e criar um commit-baseline do estado atual, como trilha de auditoria para 10 especialistas escrevendo no mesmo diretório.
- NÃO aprovado por enquanto: worktrees. O time trabalha na mesma árvore com propriedade de área; worktrees exigiriam integração e aumentariam o risco de divergência.
- Execução: apenas CTO ou DevOps rodam comandos git. Nenhum outro especialista commita, reseta ou faz checkout.
- O commit-baseline deve incluir o estado atual inteiro (inclusive company/) e não deve apagar nem mover nada. Depois do baseline, sem commits automáticos: proponha ao CEO a política de commits.
- Registre a decisão em ADR-0001 e continue o próximo ciclo.
## 2026-12-23T22:13:43.013Z - Próximas prioridades de arquitetura
- Reserva de números de migração: crie company/architecture/LOCKS.md (migração, porta, banco) antes de qualquer 0010.
- Isolamento de ambiente: proponha UMA regra operacional para porta/.local-db/.next (quem pode subir servidor, com que banco). QA coordena runtime; devs usam lint/tsc/unit; porta 3000 é externa e intocável.
- Remote GitHub: fica para quando o fundador fornecer credenciais; por ora só git local + baseline.
- Atualize o OVERVIEW com essas decisões no próximo ciclo.