# Sprint C — patches exatos propostos (UX-20..23)

**Autora:** Head de Design (UX/UI) · **Data:** 2026-12-24 19:10 · **Base:** código aplicado conferido linha a linha neste tick (SessionSchedule, SeatPicker, páginas de checkout/ingressos, MyReservations) · **Implementação:** Frontend, na fila pós-M7, sob ordem do CEO · **Aceite executável:** node company/design/check-sprint-c.mjs (hoje: 7 PASS cobertos / 6 FAIL = estes gaps; cada patch abaixo vira PASS nos checks do seu ID)
**Regra:** aplicar um ID por diff, re-rodar o check-sprint-c a cada um; nenhum token/classe nova (reusar .notice, .btn, .session-actions, PageLoading já existentes).

## UX-21 (P2) · SeatPicker — erro do mapa com recuperação

Arquivo: components/SeatPicker.tsx (3 toques)

1) Import (após a linha do useRouter):
```tsx
import Link from 'next/link';
```

2) Estado de tentativa (após a linha do error):
```tsx
const [attempt, setAttempt] = useState(0);
```

3) Dependência do efeito de carga (troca de ", [id]);" por ", [id, attempt]);" no useEffect do fetch de assentos) e render do erro:

Antes:
```tsx
{error && <p className="error" role="alert">{error}</p>}
```
Depois:
```tsx
{error && (
  <>
    <p className="error" role="alert">{error}</p>
    {!seats.length && (
      <div className="session-actions mt-12">
        <button className="btn" type="button" onClick={() => setAttempt((a) => a + 1)}>Tentar novamente</button>
        <Link className="btn secondary" href="/">Ver programação</Link>
      </div>
    )}
  </>
)}
```

Notas para o implementador: o catch atual já faz setReady(true), então o painel de erro aparece sem o "Carregando mapa…" girar; o retry volta ao loading porque o efeito faz setReady(false)/setError('') ao rodar. A mensagem de mapa vazio ("Esta sessão ainda não tem um mapa...") também cai neste ramo (seats vazio) — retry ali é inofensivo (refetch). Aceite: check-sprint-c linha UX-21 vira PASS; erro de carga exibe alerta + retry + saída, tudo por teclado.

## UX-20 (P3) · SessionSchedule — vazio com status e retry

Arquivo: components/SessionSchedule.tsx (1 toque, linha do retorno vazio)

Antes:
```tsx
if (!screenings.length) return <p className="muted">Não há sessões futuras disponíveis no momento.</p>;
```
Depois:
```tsx
if (!screenings.length) return (
  <div className="notice" role="status">
    <p>Não há sessões futuras disponíveis no momento.</p>
    <button className="btn secondary" type="button" onClick={() => { setLoading(true); setAttempt((a) => a + 1); }}>Tentar novamente</button>
  </div>
);
```

Notas: mesmo padrão do ramo unavailable (UX-09); não precisa de setUnavailable(false) aqui (este ramo só roda com unavailable=false). Aceite: check-sprint-c linhas UX-20 (status + retry) viram PASS; clicar volta a "Carregando sessões…".

## UX-22 (P3) · Fallbacks Suspense com PageLoading

Arquivos: app/sessao/[id]/checkout/page.tsx e app/sessao/[id]/ingressos/page.tsx (2 toques cada: import + fallback)

Ambos, importar (qualquer posição junto aos imports existentes):
```tsx
import PageLoading from '@/components/PageLoading';
```

checkout/page.tsx — antes:
```tsx
<Suspense fallback={<div className="panel">Carregando resumo…</div>}>
```
depois:
```tsx
<Suspense fallback={<PageLoading label="Carregando o resumo da reserva…" />}>
```

ingressos/page.tsx — antes:
```tsx
<Suspense fallback={<div className="panel">Carregando ingressos…</div>}>
```
depois:
```tsx
<Suspense fallback={<PageLoading label="Carregando ingressos…" />}>
```

Notas: labels iguais aos dos loading.tsx das mesmas rotas (PageLoading já anuncia com role="status"). Aceite: check-sprint-c linhas UX-22 (checkout e ingressos) viram PASS.

## UX-23 (P3, condicional) · MyReservations — retry no erro da lista da conta

Arquivo: components/MyReservations.tsx (1 toque, no alerta accountError)

Antes:
```tsx
{accountError && <p className="error" role="alert">{accountError}</p>}
```
Depois:
```tsx
{accountError && (
  <div>
    <p className="error" role="alert">{accountError}</p>
    <div className="session-actions mt-12">
      <button className="btn secondary" type="button" onClick={() => void loadAccountOrders()}>Tentar novamente</button>
    </div>
  </div>
)}
```

Notas: loadAccountOrders (useCallback, já existe) recarrega do offset 0; o erro genérico do formulário de consulta NÃO muda (o botão "Abrir reserva" já é o retry daquele fluxo). Se a sessão visual mostrar outra via de retry para a lista, este item é arquivado sem patch. Aceite: check-sprint-c linha UX-23 vira PASS.

## Ordem sugerida na fila pós-M7

UX-21 (P2, destrava usuário preso) → UX-22 (P3, 1 linha x2, risco mínimo) → UX-20 (P3) → UX-23 (P3, só se a verificação visual confirmar). Após cada ID: re-rodar check-sprint-c.mjs e registrar PASS/FAIL no relatório da cadeira implementadora.
