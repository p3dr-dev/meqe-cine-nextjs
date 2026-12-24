# LOCKS - Reserva de recursos compartilhados

> Dono: CTO · Atualizado: 2026-12-23 19:18 (-03:00)
> Regra: registre a reserva ANTES de usar o recurso e libere quando terminar. Nunca edite a reserva de outro dono; em conflito, fale com o CTO.

## Migrações de banco

| Número | Arquivo | Dono | Status |
|---|---|---|---|
| 0001-0009 | existentes | Backend (histórico) | Aplicadas; não renumerar |
| 0010 | - | - | **Livre** - combine com o CTO antes de criar |

## Portas

| Porta | Uso | Dono | Status |
|---|---|---|---|
| 3000 | dev server do operador (processo externo) | Operador/Fundador | **Intocável**: ninguém mata ou reinicia |
| 3100+ | servidores de teste/e2e | QA (coordena o runtime) | QA reserva caso a caso |
| 54328 | PGlite do dev server | Operador | Intocável |
| 54330 | PGlite do offline-check | QA | Reservada pelo script |
| 54331 | PGlite do e2e | QA | Em uso (e2e em andamento) |

## Bancos e diretórios de dados

| Recurso | Dono | Regra |
|---|---|---|
| `.local-db/` | Operador | Intocável |
| `.local-db-qa-e2e/` | QA | Só QA |
| `.local-db-offline/` | QA | Só QA |
| `backups/` | Operador | Não apagar; contém dados pessoais (LGPD) |

## Build

| Recurso | Regra |
|---|---|
| `.next/`, `.next-pglite/` | Um build pesado por vez; QA concentra os builds. Devs rodam só lint/tsc/unit. |
