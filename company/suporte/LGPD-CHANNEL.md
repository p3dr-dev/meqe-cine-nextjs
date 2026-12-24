# Canal LGPD — especificação do Suporte (sem dados pessoais)

## Estado atual (evidência)
- /privacidade publica coleta/finalidade/retenção parcial e direitos; controlador sem e-mail/DPO; "prazo comercial" indefinido p/ pedidos.
- Autossserviço logado: baixar dados JSON e excluir conta em /conta (senha exigida na exclusão); pedidos persistem anonimizados p/ fins fiscais (privacidade:60-64).
- Visitante: acesso/correção/exclusão só presencial na bilheteria (mesma fonte). Sem formulário/canal remoto, sem prazo publicado.

## Fluxo proposto (aguarda aprovação CEO/Pedro + Security)
1. **Portas de entrada:** (a) autossserviço /conta; (b) presencial bilheteria c/ documento; (c) canal formal a definir pelo fundador (e-mail do cinema ou formulário) — NÃO inventar endereço.
2. **Protocolo:** registrar data, canal, tipo de pedido (acesso/correção/exclusão/oposição/anonimização), status. Sem registrar conteúdo sensível nem documento.
3. **Ack:** 2 dias úteis com número de protocolo e prazo legal (resposta completa em até 15 dias, art. 19 LGPD).
4. **Execução:** feita só por quem tem acesso (Backend/Security via CEO). Suporte acompanha prazo e comunica desfecho, sem manipular dados.
5. **Exceções a explicar:** pedidos pagos/fiscais podem ser anonimizados, não apagados do histórico; exclusão de conta encerra sessões e não recupera reservas.
6. **Incidente:** suspeita de acesso/vazamento → INC-1 ao CEO/Security imediatamente; suporte não investiga nem confirma exposição a terceiros.

## Decisões necessárias (ver inbox/ceo/suporte.md)
Canal formal + encarregado (DPO/contato), titular do canal, prazos internos, prazo de retenção de pedidos (substituir "prazo comercial").
