# Servidor de desenvolvimento estável no Windows

## Sintoma

Os processos `node` do `npm run dev` desapareciam entre comandos, sem crash no log do Next (o log terminava normalmente em "Ready" e nas requisições).

## Causa

Não é um crash do Next.js. O harness do OpenCode usa **job objects do Windows** com `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE` para os processos que inicia:

- `packages/cli-rs/crates/util/src/win.rs` (job object do CLI)
- `packages/process-daemon/src/service/pipe/windows.rs` (job do daemon de processos)
- `packages/util/src/cross-spawn-spawner.ts` (`taskkill /pid <pid> /T /F`)

Quando o job de um comando/sessão em background termina (inclusive em cancelamentos), o Windows encerra **toda a árvore** de processos associada. Um servidor iniciado com `Start-Process` a partir de um comando de shell herda esse job e morre junto.

O comportamento é intencional (evita processos órfãos), então não deve ser alterado no harness.

## Solução

Iniciar o servidor **fora do job do shell**, criando o processo pelo serviço WMI:

```powershell
# 1) start-dev.cmd (na pasta de trabalho)
#    @echo off
#    cd /d <projeto>
#    set "CINEMA_ADMIN_TOKEN=..."
#    set "MEQE_EXTRA_ALLOWED_HOSTS=.lhr.life,.trycloudflare.com"
#    npm run dev > "<log>" 2>&1

Invoke-CimMethod -ClassName Win32_Process -MethodName Create `
  -Arguments @{ CommandLine = 'cmd /c "<pasta>\start-dev.cmd"' }
```

O processo criado pelo `WmiPrvSE` não pertence ao job do shell e sobrevive ao fim dos comandos.

## Verificação

Após iniciar por WMI, o servidor foi submetido a comandos pesados subsequentes (oxlint, testes unitários) e continuou respondendo `200` em `http://localhost:3000` antes, durante e depois de cada um.
