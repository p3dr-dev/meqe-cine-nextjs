# Specs de escalação via CEO — Suporte (sem código; donos decidem)

## S1 Produto/Backend: "Esqueci minha senha" (prioridade alta)
Problema: AuthForm só tem login/cadastro; troca exige login+senha atual (/conta). Cliente trancado = bilheteria/DM sem saída segura.
Requisitos de atendimento: (1) fluxo self-service sem pedir senha a terceiros; (2) mensagem ao cliente sem revelar se o e-mail existe; (3) respeitar limite atual (5 tent./15 min/origem) e invalidar sessões como a troca atual; (4) depende de provedor de e-mail (Board: pendente do fundador) — até lá, roteiro presencial da macro 4.
Aceite do Suporte: roteiro 4 do Playbook passa a apontar o link real; QA cobre e-mail inexistente/expirado/rate-limit.

## S2 Frontend (via CEO): página /ajuda + telefone no rodapé
Problema: sem /contato|ajuda|faq; telefone (14) 3441-5632 só no README.
Conteúdo: docs/suporte/FAQ.md verbatim (com pendências "[PENDENTE CEO]" removidas só após decisão). Links: header "Ajuda" + rodapé; manter /meia-entrada e /privacidade.
Aceite: cliente acha ajuda em 1 clique da home e da reserva; nenhuma promessa nova (sem WhatsApp/e-mail não aprovados).

## S3 Security/Financeiro/CEO: canal LGPD + retenção
Decidir: e-mail/formal do cinema, encarregado, prazo interno, retenção de pedidos que substitua "prazo comercial" em /privacidade.
Aceite do Suporte: LGPD-CHANNEL.md sai de proposta p/ operacional; macros atualizadas no mesmo ciclo.

## S4 Produto: cancelamento/consulta do visitante
Problema: autoatendimento de cancelamento é da conta logada; visitante depende da bilheteria.
Requisitos de atendimento: decidir se lookup por código+contato permite cancelar held sem conta, ou manter bilheteria com roteiro explícito no FAQ. Sem acesso do Suporte a pedidos (regra atual).
