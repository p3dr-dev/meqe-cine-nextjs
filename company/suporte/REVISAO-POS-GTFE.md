# Revisao pos-GT-FE — FAQ/macros vivos x site (2026-12-24)

Fonte pos-GT-FE: titulos em app/**/page.tsx + layout.tsx lidos neste ciclo; precos em SiteFooter.tsx:13 e app/meia-entrada/page.tsx:57; prazo em CheckoutForm.tsx:158,164.

| Tema | Site agora (evidencia) | FAQ/macros | Veredito |
|---|---|---|---|
| Titulo home | "Meqe Cine Tupa | Programacao, ingressos e meia-entrada" app/page.tsx:10 | FAQ nao cita titulo; repele expectativa: pre-reserva != ingresso, Pix/cartao nao online | OK texto; RISCO leve: "ingressos" no titulo pode gerar "comprar online?" -> registrar tema expectativa-ingresso-online e escalar via CEO a Growth/Frontend se recorrente (titulo e deles) |
| Titulo meia | "Meia-entrada em Tupa | Meqe Cine" app/meia-entrada/page.tsx:7; H1 e rota /meia-entrada inalterados (27) | FAQ linka rota e H1, nao o <title> | OK, sem troca de texto |
| Preco | Inteira R$ 40 / Meia R$ 20 (rodape:13, meia:57) | FAQ item 1 e macro 3 = R$40/R$20 | Inalterado, consistente |
| Prazo pre-reserva | "Pague em ate 15 minutos... Reservar por 15 minutos" CheckoutForm:158,164; sem "renovar" na UI app/components | FAQ/macro1/roteiro1 = 15 min, sem renovacao prometida | Inalterado, consistente (P0-2 renovavel nao aparece na UI: nao prometer) |
| Meia/cota/documentos | Cota 40% meia:52; docs e completar p/ inteira inalterados | FAQ item meia + macro 3 fieis | Inalterado, consistente |
| Pagamento | Checkout:158 "somente presencial... nao processa Pix nem cartao" | FAQ item 2, macro 2 | Inalterado, consistente |

Acoes aplicadas neste ciclo (docs/suporte/): carimbo de revisao no FAQ.md; macro 9 (abertura/lotacao) no MACROS.md. Nenhuma promessa nova. Se o titulo "ingressos" virar tema repetido no REGISTRO (>=3 no dia ou em 2 dias), vira proposta ao CEO p/ Growth/Frontend — Suporte nao edita metadata.

## Addendum GT-FE-02 (2026-12-24, reconferencia)
BOARD registra GT-FE-02 entregue; titulos relidos no codigo = mesma tabela acima (home:10, meia:7); app/ajuda/page.tsx exists=false (S2 nao ao vivo). FAQ ganhou carimbo explicito disso. Nenhuma afirmacao de pagina/canal nao publicado entra em FAQ/macros.
