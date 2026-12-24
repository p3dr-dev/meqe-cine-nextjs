# SPEC-S2 — Pagina Ajuda/Contato (para Frontend publicar via CEO; texto = docs/suporte/FAQ.md)

Pedido do Suporte (Ciclo 2). Canal formal (e-mail/telefone no site/expediente) PENDE DO PEDRO (BOARD 19:54Z): a pagina deve nascer SEM depender disso — blocos condicionais abaixo desligados ate aprovacao, nada inventado.

## Problema (evidencia)
app/{contato,ajuda,faq,suporte} inexistentes; header so Programacao/Minhas reservas/Equipe/Entrar (SiteHeader.tsx); rodape sem telefone/e-mail (SiteFooter.tsx) embora README liste (14) 3441-5632. Resultado: duvidas repetidas viram DM/bilheteria, e /entrar nao tem para onde mandar quem esqueceu a senha.

## Rota e entradas (decisao Frontend, sugestao)
Sugestao: /ajuda unica (nao criar /contato duplicada). Links: header ("Ajuda"), rodape e contextos: /entrar ("Esqueci minha senha" ate S1 sair -> ancora FAQ), /reserva (cancelamento/consulta), /privacidade (secao LGPD -> ancora "Meus dados").
SEO/indexacao: decidir c/ Growth/Frontend (FAQ publico e candidato a indexavel; nenhuma promessa de schema nesta spec).

## Conteudo — usar docs/suporte/FAQ.md como fonte (copiar, nao reescrever)
Ordem: Quanto custa | Como reservo (15 min, pre-reserva != ingresso) | Como pago (presencial, sem Pix/cartao online) | Reserva expirou | Como cancelo | Perdi o codigo | Meia-entrada/documentos (link /meia-entrada) | Esqueci minha senha (honesto ate S1) | Meus dados/LGPD (link /privacidade, /conta) | Preciso falar com alguem.
Bloco "falar com alguem" em 2 versoes:
- A (publicar JA, sem pendencia): endereco Rua Caingangs, 326 – Centro, Tupa/SP CEP 17600-070; Ter–Dom (rodape); Instagram/Facebook @meqecine; atendimento na bilheteria.
- B (so apos Pedro aprovar): telefone (14) 3441-5632, e-mail formal, expediente do suporte — ligar/desligar sem redesign; remover o "[PENDENTE CEO]" do FAQ ao ativar B.
Proibido publicar: WhatsApp, e-mail ou horario nao aprovados; prazo/data de S1.

## Aceite (QA/UX valida)
[ ] Ajuda alcancavel em 1 clique da home (header/rodape) e dos contextos acima, mobile 360px sem overflow.
[ ] Textos batem com /meia-entrada e /privacidade (preco R$40/R$20, 15 min, cota 40%, LGPD self-service) — divergencia = bug de conteudo.
[ ] Sem placeholder visivel ao cliente; bloco B ausente nao deixa buraco/layout quebrado.
[ ] Acessibilidade: headings em ordem, links descritivos, contraste/foco como padrao do site.
[ ] Lancar nao depende de e-mail/DPO/telefone: se Pedro atrasar, versao A entra sozinha.

## Rollout do Suporte
Publicou -> atualizo Playbook (remover "sem pagina de ajuda"), macros passam a linkar /ajuda#tema, registro diario mede queda de tema repetido. Trecho de outra area nunca editado por mim: este arquivo e a spec; implementacao e do Frontend.
