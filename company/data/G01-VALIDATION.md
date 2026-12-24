# Validação do schema de eventos G-01

Dono: Head de Dados/Analytics (`dados`) · Status: plano pronto; execução pendente da entrega do Backend · Fonte de verdade: `docs/growth/MEASUREMENT-SPEC.md` (G-01 em `company/growth/AUDIT.md`).

## 1. Pré-condições

- [ ] Migração de `cinema_growth_events` aplicada e `POST /api/eventos` publicado.
- [ ] Versão da spec registrada (data/hash) - se o contrato mudar, a validação acompanha.
- [ ] Servidor de teste próprio em porta 3100+ (a 3000 é protegida) e banco local/QA.

## 2. Schema e retenção

- [ ] Colunas exatamente: `id BIGSERIAL`, `name TEXT NOT NULL`, `path TEXT`, `props JSONB NOT NULL DEFAULT '{}'`, `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`.
- [ ] Índices `(created_at)` e `(name, created_at)`.
- [ ] Sem FK para pedidos/contas e sem coluna de PII.
- [ ] Retenção de 90 dias na inserção (inserir registro antigo e provar a remoção).
- [ ] Nenhum segredo/token na tabela.

## 3. Contrato de entrada

- [ ] `name` fora da allowlist é rejeitado/descartado conforme a decisão do item 7.
- [ ] Props fora da allowlist do evento são descartadas (não gravadas).
- [ ] Payload > 1 KB é rejeitado.
- [ ] Valores só string/número/boolean.
- [ ] PII no payload (nome, telefone, e-mail, IP, user-agent completo, texto livre) é rejeitada.
- [ ] `path` não guarda query string nem UUID de reserva (ver item 7).
- [ ] Cliente respeita `navigator.doNotTrack === '1'`.
- [ ] Falha de evento nunca bloqueia a navegação.

## 4. Privacidade

- [ ] Varredura de chaves e valores por termos de PII (`name`, `phone`, `email`, `ip`, `user-agent`, `document`, `cpf`, `senha`) - só falsos positivos justificados.
- [ ] Nenhum IP, cookie ou referrer completo gravado.
- [ ] `path` normalizado por rota.
- [ ] Política de privacidade descreve o evento anônimo e a retenção de 90 dias.
- [ ] Mínimo de 5 eventos por célula no painel (anti-reidentificação).

## 5. Qualidade e consultas

```sql
-- volume por evento e dia
SELECT name, to_char(created_at AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD') AS dia, COUNT(*) AS n
FROM cinema_growth_events GROUP BY 1,2 ORDER BY 2 DESC, 1;

-- reconciliação reservation_created x cinema_orders (dia SP)
SELECT
  (SELECT COUNT(*) FROM cinema_growth_events
    WHERE name='reservation_created' AND created_at >= $1 AND created_at < $1 + INTERVAL '1 day') AS eventos,
  (SELECT COUNT(*) FROM cinema_orders
    WHERE created_at >= $1 AND created_at < $1 + INTERVAL '1 day') AS pedidos;

-- props efetivamente usadas (contrato emergente)
SELECT name, prop, COUNT(*) FROM cinema_growth_events, jsonb_object_keys(props) AS prop
GROUP BY 1,2 ORDER BY 1,2;

-- nomes desconhecidos (deve ser 0)
SELECT name, COUNT(*) FROM cinema_growth_events
WHERE name NOT IN ('page_view','screening_click','seat_select','seats_continue','tickets_continue','checkout_submit','reservation_created','reservation_error','reservation_view','pwa_install')
GROUP BY 1;
```

- [ ] Funil com contagem decrescente por etapa (aceita variação por múltiplas abas).
- [ ] `reservation_created` × `cinema_orders` com diferença ≤ 5% (critério da spec).
- [ ] `reservation_error.error_code` só com códigos reais do app.
- [ ] Nenhum evento sem props onde a spec exige campo.
- [ ] Painel `/admin` mostra as 6 etapas nos 3 períodos e bate com as queries.

## 6. Decisão de aceite

Preencher critério / evidência / OK-NÃO e só declarar G-01 validado quando todos forem OK. Qualquer NÃO volta ao Backend/Frontend/Growth com a query que prova.

## 7. Bloqueios e ambiguidades da spec (resolver antes da implementação)

1. **400 × 204**: a spec diz "nome desconhecido → 400" e também "resposta sempre 204". Definir um comportamento (recomendo 204 + log interno, pelo motivo anti-bot da própria spec).
2. **Rate limit**: "igual ao de reservas" = 3 requisições/15 min por identidade (`enforceRateLimit`, `lib/server/booking.ts`) - inviável para `page_view` (3 páginas em 15 min). Propor balde próprio, por exemplo 60 eventos/15 min.
3. **`path` com UUID de reserva**: `/reserva/{id}` contém o código de acesso da reserva (a consulta pública usa o UUID). Normalizar por rota antes de gravar.
4. **`reservation_created`**: definir se dispara no hold criado ou no pago. A reconciliação com `cinema_orders.created_at` depende disso; para o funil, o natural é o hold criado.
5. **Sem `session_id` anônimo**: sem um id efêmero por aba, o "funil" é contagem agregada de eventos, não conversão por jornada; as taxas por etapa viram razões ingênuas. Decidir se vale um id aleatório por aba (sem cookie persistente) em `props`.
6. **DNT**: respeitar DNT exclui usuários do funil (viés); documentar.
7. **Retenção na inserção**: se não chegar evento, dado velho fica; documentar a limpeza também no job/backup.