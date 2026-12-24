# Ritual diário de triagem — Suporte (v1)

## Antes da primeira sessão do dia (15 min)
1. Ler BOARD, inbox/suporte, reports/suporte.
2. Conferir canais registrados (DM/telefone/bilheteria do dia anterior) e fila LGPD (prazos!). Sem sistema de tickets até decisão do CEO: usar registro datado em company/suporte/REGISTRO-AAAA-MM-DD.md (tema, prioridade, desfecho, escalação — nunca dado pessoal).
3. Avisar bilheteria/Admin sobre: sessões de hoje, possíveis casos INC abertos, pedidos LGPD protocolados.

## Durante o expediente
- P1: ack imediato + update a cada 30 min até resolver/escalar.
- INC-1 (vazamento/sistema fora/sessão hoje travada p/ muitos): parar e escalar ao CEO na hora; comunicação ao cliente só factual ("estamos verificando, bilheteria segue atendendo" se verdade).
- INC-2 (erro repetido em reserva/pagamento/login): registrar prints/horários, escalar QA via CEO no mesmo turno.
- INC-3 (1 cliente, contornável na bilheteria): resolver c/ roteiro Playbook, registrar p/ tendência.
- INC-4 (dúvida/FAQ): responder c/ macro, anotar p/ FAQ.

## Escala p/ CEO (único canal; cada destino recebe o quê)
| Destino via CEO | Suporte envia | Nunca envia |
|---|---|---|
| Produto | Dúvida recorrente, beco sem fluxo (ex.: esqueci senha), pedido de feature | Print com dado pessoal |
| Backend | Falha de login/sessão/cancelamento, erro API reproduzível | Senha/código de sessão |
| QA | Prints, horário, sessão, passos do cliente, nº de afetados | Dados de outros clientes |
| Security | Suspeita de acesso indevido/LGPD sensível | — (encaminhar na hora, sem investigar) |
| Financeiro | Preço/divergência de valor/pagamento presencial confuso | Dados bancários (não existem no site) |
| Frontend (via CEO) | Texto/link faltando no site (telefone, FAQ) — spec em docs/suporte/ | Edita código (proibido ao Suporte) |

## Fim do dia (10 min)
Atualizar reports/suporte.md (<=25 linhas: feito, evidência, bloqueio, próximo) e inbox/ceo/suporte.md se houve escalação/bloqueio. Contar temas do dia; 3+ iguais = propor macro/FAQ/spec no ciclo seguinte.
