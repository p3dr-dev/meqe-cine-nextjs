# Auditoria — próximos itens revalidados (pós Sprint C)

**Autora:** Head de Design (UX/UI) · **Data:** 2026-12-24 19:21 · **Método:** revalidação no código atual dos achados ainda abertos do AUDIT.md (snapshot 2026-12-23), por severidade · **Implementação:** Frontend, sob ordem do CEO · **Patches:** exatos abaixo para os gaps confirmados; itens já resolvidos registrados sem patch.

## Status por item (evidência atual)

| Item AUDIT | Sev. | Status agora | Evidência |
|---|---|---|---|
| UX-07 recuperação de senha | P1 | RESOLVIDO | Link em AuthForm.tsx:88 para /recuperar-senha (rota existe: app/recuperar-senha/page.tsx) + ResetPasswordForm em app/redefinir/page.tsx + texto-guia L80. Fluxo completo (pedido + token), não só o mínimo. |
| UX-11 next/link | P2 | RESOLVIDO amplo, residual menor | 19 arquivos importam next/link. Residual: SessionSchedule usa <a> nas sessões (L100/L113, href /sessao/.../assentos) — patch AUDIT-11R abaixo. |
| UX-12 loading sem casca | P2 | GAP confirmado | Root layout não renderiza SiteHeader/SiteFooter (grep vazio em app/layout.tsx); loading.tsx renderizam só <main> — header/footer somem durante o loading. Patch abaixo. |
| UX-13 admin sem volta ao site | P2 | GAP confirmado | AdminDashboard: eyebrow é div sem link (L731), ações só Atualizar/Sair; nenhum href para / no arquivo. Patch abaixo. |
| UX-14 InstallPrompt x CTA | P2 | FIXADO | InstallPrompt.tsx:35 retorna null em rotas /sessao (comentário L34 cita a barra de assentos). Sem patch. |
| UX-15 alvos/rótulos de assento | P2 | GAP confirmado | globals.css: @760 .seat-row .seat font-size 9px; @380 minmax 28px e font-size 8px. Patch abaixo (piso 10px + 32px). |
| UX-16 paleta de superfícies | P2 | ABERTO (ciclo próprio) | Tokens atuais convivem com hex hardcoded de superfícies (.top, sessões). Refactor de tokens exige decisão de design — não é patch de 1 linha; fica como próximo item estrutural após os patches abaixo. Sem patch neste ciclo. |
| UX-27 (AUDIT) assentos ocupados disabled | P3 | GAP confirmado | SeatPicker L120 disabled={!isAvailable}, sem aria-disabled; toggle já ignora clique em indisponível (L76) e aria-label já diz reservado/vendido. Patch de 1 linha abaixo. |

## AUDIT-13 (UX-13, P2) · AdminDashboard — voltar ao site

Arquivo: components/AdminDashboard.tsx (Link já importado no arquivo — conferir na aplicação).

Onde está o eyebrow (L731):
```tsx
<div className="eyebrow">Meqe Cine</div>
```
Depois:
```tsx
<Link href="/" className="eyebrow" aria-label="Meqe Cine - voltar à página inicial">Meqe Cine</Link>
```
E nas ações do cabeçalho, antes do botão Atualizar, adicionar:
```tsx
<Link className="btn ghost" href="/">Voltar ao site</Link>
```
Nota: aplicar o mesmo link na tela de login do admin se ela não reutilizar este cabeçalho (localizar o return do estado de login no arquivo). Aceite: qualquer estado do admin alcança / por teclado em no máximo 2 Tabs a partir do topo.

## AUDIT-15 (UX-15, P2) · Assentos — piso de fonte 10px e 32px

Arquivo: app/globals.css (linhas minificadas 8 e 9 no snapshot atual).

Antes (2 trechos exatos):
```css
@media(max-width:760px){.seat-row{grid-template-columns:repeat(var(--seat-count),minmax(0,32px));gap:6px}.seat-row .seat{font-size:9px}}
@media(max-width:380px){.seat-row{grid-template-columns:repeat(var(--seat-count),minmax(0,28px));gap:4px}.seat-row .seat{font-size:8px}}
```
Depois:
```css
@media(max-width:760px){.seat-row{grid-template-columns:repeat(var(--seat-count),minmax(0,32px));gap:6px}.seat-row .seat{font-size:10px}}
@media(max-width:380px){.seat-row{grid-template-columns:repeat(var(--seat-count),minmax(0,32px));gap:4px}.seat-row .seat{font-size:10px}}
```
Nota: buscar outras ocorrências de font-size 8px/9px em regras .seat (ex.: bloco .seat-grid @380) e elevar ao mesmo piso de 10px. Linhas com muitas colunas rolam no .seat-rows (overflow-x já tratado). Aceite: fonte do assento nunca abaixo de 10px; alvo nunca abaixo de 32px; responsive sem overflow novo.

## AUDIT-11R (UX-11 residual, P2) · SessionSchedule — sessões com Link

Arquivo: components/SessionSchedule.tsx. Adicionar import de Link de next/link se ausente e trocar os dois <a> das sessões (snapshot: L100/L113, href /sessao/<id>/assentos, classes session-btn) por Link com os mesmos atributos e fechamento correspondente. Âncoras de mesma página (skip links, subnav do admin) ficam como estão. Aceite: clique na sessão sem recarga de documento; restam zero <a> de navegação interna fora âncoras (grep de conferência do implementador).

## AUDIT-12 (UX-12, P2) · loading.tsx — espelhar a casca

Arquivos: app/sessao/[id]/assentos/loading.tsx, ingressos/loading.tsx, checkout/loading.tsx, app/reserva/[id]/loading.tsx (padrão atual idêntico nos 4: só <main> com PageLoading).

Depois (esqueleto por arquivo, mantendo o label atual de cada um):
```tsx
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import PageLoading from '@/components/PageLoading';

export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main className="wrap" id="conteudo" tabIndex={-1}><PageLoading label="LABEL-ATUAL" /></main>
      <SiteFooter />
    </>
  );
}
```
Nota de decisão: isto pressupõe que as páginas finais renderizam header/footer próprios (confirmado no snapshot: o layout raiz não os renderiza). Alternativa estrutural — mover header/footer para o layout raiz e remover das páginas — é mais limpa, mas é refactor maior: decisão do Frontend/CTO. Não aplicar os dois. Aceite: durante o loading, header, navegação e rodapé presentes; sem salto/duplicação ao trocar para o conteúdo.

## AUDIT-27 (P3 do AUDIT) · SeatPicker — ocupado descobrível por teclado/SR

Arquivo: components/SeatPicker.tsx (L120 no snapshot). Troca de 1 atributo:
```tsx
disabled={!isAvailable}
```
Depois:
```tsx
aria-disabled={!isAvailable}
```
Notas: o toggle já retorna para indisponível (L76), a classe taken já traz cursor not-allowed pelo CSS, e o aria-label já anuncia reservado ou vendido. O botão segue na ordem de Tab (descoberta por SR/teclado) sem ativar. Aceite: assentos ocupados são focáveis e anunciados como indisponíveis; clique/Enter não muda a seleção.

## Ordem sugerida e aceite executável

1. AUDIT-13 (1 link + 1 botão-link, P2) → 2. AUDIT-15 (piso tipográfico, P2) → 3. AUDIT-11R (2 tags, P2) → 4. AUDIT-27 (1 atributo, P3) → 5. AUDIT-12 (casca nos loadings, P2, decisão de estrutura) → 6. AUDIT-16 (tokens de superfície, ciclo próprio de design).
Após os patches aplicados, criar company/design/check-audit-next.mjs no mesmo regime dos checks A/B/C e rodar até verde estrutural; a confirmação visual entra na sessão de capturas armada (browser).
