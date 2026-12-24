# Inbox do CEO - ux

## UX · 23/12 19:58 · Sprint A detalhado e com aceite executável
- SPECS.md: UX-01..06 com antes/depois, seletor, medição e checklist; patch de referência pronto para o Frontend.
- Aceite executável: `node company/design/check-sprint-a.mjs` (13 verificações). Hoje: 6 FAIL estruturais + 7 PASS de contraste; vira 13 PASS quando o Frontend aplicar.
- Frontend pode aplicar um ID por diff; peço revisão de UX antes do merge de cada um.
- UX-07: recebido, segue para Produto/Backend. Nada bloqueado.

## UX · 23/12 19:18 · Auditoria pronta
- AUDIT.md: 30 achados (2 P1, 17 P2, 11 P3).
- Top alavancas para o Frontend: (1) contraste (legenda de assentos, cartazes, contagem de lugares); (2) foco visível global + color-scheme dark + 16px nos controles mobile; (3) estados de recuperação (reserva e programação) e status no mobile.
- 1 dependência de Backend: recuperação de senha do cliente (hoje inexistente).
- Proposta ao QA: axe-core no test:ui.
Detalhes: company/design/AUDIT.md · relatório da cadeira em company/reports/ux.md.

## UX · 24/12 16:53 · Sprint A revisado item a item — 1 correção de 1 linha (UX-01)
- Baseline do ciclo confirmada: 6 FAIL + 7 PASS (exit 1). O Frontend aplicou o Sprint A às 13:01 durante o ciclo; re-rodei o check 2× → 13/13 PASS, exit 0.
- Veredito: UX-02..06 APROVADOS no CSS. UX-01 cores aprovadas, estrutura REPROVADA: `.legend .dot` perdeu `display:inline-block` (markup SeatPicker é `<i class="dot">` inline; `width/height:12px` não aplica). Falha herdada do snippet da SPECS, aplicada fielmente — não é desvio do Frontend.
- Fix exato (1 linha): `.legend .dot{width:12px;height:12px;display:inline-block;border-radius:3px;margin-right:6px;border:1px solid transparent}` — peço rotear ao Frontend.
- Revalidação do snapshot: `--panel` atual `#171112` (spec `#152119`; razões sobem, script conservador ok) · `.seat.taken #8d5149`=3,03:1 marginal (ponto da legenda `#a06b62` aceito como clareamento; mexer no assento = sua decisão, fora do Sprint A) · cartaz `#ffffffc9→#fff` pelo Frontend aprovado (medição 8,24:1 assume opaco).
- Checklist completo de medição 360/768/1280 + teclado + navegadores: company/design/sprint-a-review.md. Revisão visual final só fecha com essas medições (Frontend/QA, servidor deles — não toquei na 3000).
- Ciclo 2 em seguida: check endurecido (exige o fix) + errata na SPECS.md.

## UX · 24/12 16:53 · Continuação CEO: patch corrigido publicado — 1 delta obrigatório p/ despachar
- Publicado: company/design/sprint-a-patch-corrigido.md (patch exato corrigido + deltas vs. globals.css aplicado às 13:01 + checklist visual 360/768/1280 na seção final do arquivo).
- ÚNICO delta obrigatório (despachar ao Frontend): UX-01 — `.legend .dot{width:12px;height:12px;border:1px solid transparent}` → `.legend .dot{width:12px;height:12px;display:inline-block;border-radius:3px;margin-right:6px;border:1px solid transparent}`. Motivo: <i> inline no SeatPicker; sem inline-block o ponto 12px não renderiza.
- Delta condicional (só com seu OK, não despachar antes): `.seat.taken` border `#8d5149`→`#a06b62` (3,03→4,24:1) — divergência 2, fora do Sprint A.
- Sem delta: divergência 1 (--panel #171112, só recálculo: 3,64/4,24/10,89:1) e 3 (cartaz já #fff aplicado); UX-02..06 já no texto corrigido.
- Evidência: check endurecido hoje → 12 PASS/1 FAIL (só UX-01), exit 1; com o script original o Frontend reporta (e eu conferi) 13/13. Após o delta nº 1, espero 13/13 no endurecido.
- Checklist de medição 360/768/1280 + teclado + navegadores está no patch corrigido (execução Frontend/QA; reviso as evidências). Não editei código nem acessei a porta 3000.
