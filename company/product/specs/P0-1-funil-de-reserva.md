# Spec P0-1 - Medir o funil de reserva (G-01)

Status: aprovado pelo CEO em 23/12/2026 · Contrato de eventos: `docs/growth/MEASUREMENT-SPEC.md`
Autor: Head de Produto (CPO) · Contrato original: Growth/SEO · Data: 2026-12-23
Prioridade: P0 · Roadmap: P0-1 · Dependências externas: nenhuma
Áreas: Backend, Frontend, Dados, Segurança (revisão), QA

## 1. Problema
Não existe nenhum evento de produto no app (grep por analytics/gtag/plausible/umami/vitals vazio); o admin só mostra agregados de pedidos. Sem funil não dá para saber onde o cliente desiste nem provar se uma mudança melhorou a conversão.

## 2. Objetivo
Medir a jornada de reserva de ponta a ponta, sem PII e sem cookies de rastreamento, com painel no admin e dados confiáveis para o ritual semanal de `company/data/METRICS.md`.

## 3. Decisão do CEO (23/12/2026)
- Medição **first-party** aprovada (G-01); Vercel Analytics não será contratado por ora.
- O contrato técnico de eventos, a allowlist e a tabela `cinema_growth_events` são os de `docs/growth/MEASUREMENT-SPEC.md`.
- Esta spec acrescenta os requisitos de produto (painel, reconciliação, exclusão de testes, definições de Dados) e **não duplica** a taxonomia do Growth.

## 3A. Ratificação do CEO: 204-sempre prevalece sobre a matriz 429 (2026-12-24)

- Decisão registrada no BOARD e ratificada pelo CEO: para POST /api/eventos vale o 204 sempre do RF-1 (inclusive corpo inválido, rate limit e falha interna, com descarte silencioso e sem log de corpo), prevalecendo sobre a matriz de transporte 400/403/413/429/503 do parecer GT-SEC-01 (itens 6-7). A quota própria por HMAC continua existindo como proteção, sem trocar o status público.
- Estado conferido na implementação: Backend entregou a rota nestes termos (migration 0010 + validador, suíte própria verde após o fix R1) e a Segurança homologou com a ressalva registrada desta decisão; a prova HTTP de runtime do 204-always fica para a próxima janela da QA, sem reabrir o contrato.
- Esta ratificação não altera RF-2 a RF-10 nem a exclusão de testes por is_test server-side dos eventos; o marcador source/is_test em cinema_orders é o item separado P1-9, fora do GT-BE-01.
- Matriz do contrato conferida em 2026-12-24: docs/growth/EVENT-CONTRACT.md ainda traz a matriz de transporte antiga (respostas por código nas linhas 20-29 e tabela de cenários ao final) - ou seja, o documento do contrato NÃO está ajustado ainda. O ajuste é de Growth/CEO (área docs/growth, fora de Produto) e não altera nem a prevalência desta decisão nem a implementação entregue (204-always).

## 4. Não-objetivos
- Heatmap, gravação de sessão, teste A/B, atribuição de marketing, pixels de terceiros.
- Identificar pessoa, conta, pedido ou assento em qualquer evento.
- Alterar a reserva, o pagamento ou as regras de taxa.

## 5. Requisitos de produto

- **RF-1 (contrato):** `POST /api/eventos` aceita apenas nomes da allowlist; props somente as permitidas por evento; máximo 1 KB; responde 204 sempre e registra erro de validação só no log interno.
- **RF-2 (sem PII):** proibido nome, telefone, e-mail, IP, user agent completo, texto livre, código de reserva ou assento. O IP só pode ser usado no hash HMAC já existente para rate limit, nunca armazenado no evento.
- **RF-3 (sem rastreamento):** nenhum cookie de rastreamento; respeitar `navigator.doNotTrack === '1'` não enviando eventos.
- **RF-4 (não bloqueia):** falha de evento é silenciosa e nunca altera navegação, reserva ou pagamento.
- **RF-5 (retenção):** eventos brutos apagados após 90 dias na própria inserção; agregados sem PII podem permanecer.
- **RF-6 (reconciliação):** painel compara `reservation_created` com `COUNT(cinema_orders)` e alerta se diferença > 5%.
- **RF-7 (teste):** eventos gerados por E2E/desenvolvimento são marcados e excluídos do painel de produção.
- **RF-8 (privacidade):** `/privacidade` descreve o evento anônimo, a finalidade e a retenção de 90 dias.
- **RF-9 (painel):** aba "Funil" no admin com períodos hoje/semana/tudo, 6 etapas, ciclo dos pedidos e filtro por sessão, exportável em CSV.
- **RF-10 (definições):** números do painel seguem `company/data/METRICS.md`; pedido ≠ ingresso (R2).

## 6. Funil e definições (Dados)
- Etapas de navegação: home → sessão → assentos → ingressos → checkout → reserva criada (eventos).
- Etapas de desfecho: pago, expirado, cancelado (do banco, por coorte de criação).
- Manchete: `conversao_madura` = pagos / (pagos + expirados + cancelados) da coorte com ≥ 1 dia. Diagnóstico: `conversao_corrente` = pagos / criados na semana.
- Nenhuma meta numérica antes de 4 semanas de linha de base.

## 7. Critérios de aceite

- **CA-1 (validador):** nome desconhecido, prop extra, payload > 1 KB e PII conhecida são rejeitados no teste unitário; a resposta pública continua 204.
- **CA-2 (E2E):** uma compra completa gera `checkout_submit` e `reservation_created`.
- **CA-3 (PII):** auditoria de 100 eventos reais não encontra campo proibido (Segurança).
- **CA-4 (reconciliação):** `cinema_orders` × `reservation_created` com diferença ≤ 5%; acima disso o painel mostra alerta.
- **CA-5 (retenção):** teste comprova remoção de eventos com mais de 90 dias.
- **CA-6 (privacidade):** `/privacidade` contém a descrição do evento e a retenção.
- **CA-7 (painel):** 6 etapas nos 3 períodos, ciclo de pedidos (pagos/expirados/cancelados), filtro por sessão e CSV batendo com consulta SQL direta.
- **CA-8 (DNT):** com `doNotTrack=1` simulado, nenhum evento é enviado.
- **CA-9 (resiliência):** com `/api/eventos` indisponível, a reserva conclui normalmente.
- **CA-10 (teste):** eventos de E2E marcados não aparecem no painel.
- **CA-11 (sem cookie):** após a jornada, nenhum cookie de rastreamento novo existe no navegador.

## 8. Métrica de sucesso desta entrega
- Em 2 semanas, norte + 3 métricas de apoio preenchidas a partir do painel/banco, sem planilha manual.
- Reconciliação ≤ 5%; 0 PII; nenhum aumento de erro 5xx ou latência da reserva.

## 9. Fatiamento (uma fatia por ciclo de especialista)
- **A - Backend:** `/api/eventos`, tabela, validador, retenção e testes.
- **B - Frontend:** `lib/shared/track.ts`, pontos de chamada, DNT e proteção de falha.
- **C - Dados + Frontend:** consultas do funil, painel e CSV.
- **D - QA + Segurança:** E2E, marcação de teste, auditoria de PII e de cookies.

## 10. Aberto (não bloqueia a fatia A)
- Marcador `source`/`is_test` no pedido (lacuna apontada por Dados; decisão do CEO em 2026-12-24: item P1 separado P1-9 no ROADMAP, fora do P0-1/GT-BE-01 e fora do P0-3 - Dados especifica, Produto detalha em spec própria).
- Mínimo de 5 eventos por célula no painel (privacidade, proposto pelo Growth).
- Search Console/Google Business Profile dependem do Pedro para atribuição orgânica; não bloqueia.