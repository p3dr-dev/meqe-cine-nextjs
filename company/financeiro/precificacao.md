# Precificacao atual - Meqe Cine (mapa do Financeiro)

Atualizado: 2026-12-24 | Dono: Financeiro | Decisao de preco: Pedro (fundador), via CEO/BOARD
Fontes: lib/server/booking.ts, lib/shared/rules.ts, database/migrations/0001, app/meia-entrada/page.tsx, components/, definicoes em company/data/METRICS.md (Dados)

## 1. Mapa atual (evidencia)
| Item | Valor/regra | Onde |
|---|---|---|
| Inteira | R$ 40,00 (4000 centavos) | booking.ts:11 FULL_PRICE_CENTS=4_000; CheckoutForm.tsx:68,125 literais 4_000; TicketChooser.tsx:74,166 literais 40 |
| Meia | R$ 20,00 (2000 centavos) | booking.ts:12 HALF_PRICE_CENTS=2_000; CheckoutForm.tsx:68,125; TicketChooser.tsx:74,166 |
| Texto publico | Inteira R$ 40 / Meia R$ 20 | app/page.tsx:109, components/SiteFooter.tsx:13, app/opengraph-image.tsx:30, app/meia-entrada/page.tsx:57 |
| CHECK de preco (banco) | price_cents IN (2000,4000) em cinema_seats e cinema_order_items | 0001_commerce_schema.sql:40 e :59 |
| Total do pedido | total_cents CHECK > 0 (sem faixa/amarr firmes) | 0001:21 |
| Vinculo tipo<->preco | NAO ha CHECK (half=2000/full=4000) nem total=soma dos itens | 0001 inteiro; risco R9 do Dados |
| Cota de meia | 40% da capacidade da sessao, FLOOR | lib/shared/rules.ts:33-34 halfTicketQuota; booking.ts:92 e :135 SQL FLOOR(cap*0.4); exibido em app/meia-entrada/page.tsx:52 |
| Uso da cota | conta assentos held+sold com ticket_type=half; bloqueia com HALF_QUOTA_EXCEEDED 409 | booking.ts:410-421,525-532 |
| Limite por pedido | max. 10 assentos | booking.ts:14 MAX_SEATS_PER_ORDER |
| Pagamento hoje | payment_method = counter (unico valor possivel); status held/paid/expired/cancelled, sem refunded | 0001:18-21; booking.ts:544,949 |
| Meia: elegibilidade | estudante, 60+, PCD (+acompanhante), ID Jovem 15-29; documento conferido na bilheteria antes do mark-paid | app/meia-entrada/page.tsx:34-55; booking.ts:895,938-945 verifiedHalfSeats |

## 2. Aritmetica que o fechamento precisa respeitar
- Sessao padrao 60 lugares (0001: seat_capacity DEFAULT 60): cota = FLOOR(60*0.4)=24 meias.
- Capacidade pequena perde: cap. 1-2 = 0 meias; cap. 3 = 1 meia. Qualquer sessao real deve ser testada.
- Receita maxima por assento vendido: tudo inteira = R$ 40; cota cheia de meia = 0,6*40 + 0,4*20 = R$ 32,00 (-20%).
- Logo receita oscila pelo mix mesmo com lote lotado: preco medio por ingresso entre R$ 32 e R$ 40 (sem promocoes).
- Exemplo: 100 ingressos com cota cheia (60 inteiras + 40 meias) = R$ 2.400 + R$ 800 = R$ 3.200 brutos.
- Ticket medio por pedido e preco medio por ingresso sao metricas distintas (Dados): nunca misturar pedido com ingresso.

## 3. Riscos (ordenados)
1. Preco espalhado e hardcoded: constante no servidor + literais no CheckoutForm/TicketChooser + textos + CHECK no banco. Mudar preco exige migration + codigo + textos juntos; esquecer um lugar diverge tela x cobranca x banco. [Backend/Frontend executam; Financeiro especifica]
2. Banco aceita combinacao incoerente: CHECK permite (half,4000) e (full,2000) e total_cents qualquer >0. Um bug pode cobrar errado sem o banco reclamar (Dados R9).
3. Cota implementada 3x (JS rules.ts + 2 SQLs em booking.ts:92,135). Se divergirem, tela, disponibilidade e bloqueio contam historias diferentes.
4. Cota conta held+sold: depende da expiracao preguicosa funcionar (Dados R6). Hold vencido nao varrido pode travar meia valida ou liberar a mais.
5. Meia sem prova auditavel: half_confirmed_at e gravado na reserva (booking.ts:556,564), nao na conferencia; verifiedHalfSeats do mark-paid nao persiste (Dados R5). Financeiro nao consegue provar depois quem conferiu.
6. Sem preco por sessao/dia/promocao: um unico par 40/20 para toda a programacao. Nao da para testar elasticidade, dia fraco ou estreia sem mexer no codigo/banco.
7. Sem status de estorno: pedido pago nao tem como virar refunded (Dados R8). Qualquer devolucao hoje e invisivel no sistema e na receita.
8. Enquadramento da cota: pagina afirma 40% federal; Financeiro nao valida texto legal. Pedir revisao do CEO/Seguranca antes de repetir a afirmacao em contrato/termos.

## 4. O que NAO existe (lacunas para o CEO)
- Sem tabela de precos, sem preco por sessao, sem promocao/cupom, sem taxa de servico.
- Sem custo conhecido na empresa: nenhuma planilha de aluguel, folha, distribuicao do filme, impostos ou break-even foi localizada em company/. Sem custo, preco e recomendacao - so mapa.
- Sem baseline: instalacao comeca vazia (Dados); meta de preco so apos 4 semanas de operacao (regra do Dados).

## 5. Proposta ao CEO (pendente aprovacao, sem codigo nesta cadeira)
- F1: tratar preco como dado (tabela/config por sessao) em vez de literal - proposta ao Backend/CTO.
- F2: CHECK tipo<->preco e total=soma dos itens quando o Backend migrar - proposta ao CTO (fecha R9).
- F3: manter 40/20 ate existir baseline de 4 semanas; antes disso, qualquer mudanca e chute.
- F4: Pedro decide se quer preco unico ou por sessao/dia; Financeiro modela impacto antes.
