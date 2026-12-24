# GT-SEC-01 - Roteiro de homologacao pos-GT-BE-01 (executar na entrega)
Dono: Seguranca | Pre-condicao: POST /api/eventos + tabela cinema_growth_events no ar
(servidor de teste 3100+, MEQE_DEV_LAN=1, segredos de teste via ambiente).
Parecer de desenho: GT-SEC-01-PARECER.md (10 condicoes). Este roteiro e a evidencia.

## 1. Varredura PII (SQL, banco de teste - deve dar 0)
- Linhas com cara de PII em path/props:
  SELECT COUNT(*) FROM cinema_growth_events WHERE path ~ '[0-9a-f]{8}-[0-9a-f]{4}-'
     OR props::text LIKE '%@%' OR props::text ~ '[0-9]{10,}';
- Chaves proibidas presentes:
  SELECT COUNT(*) FROM cinema_growth_events, jsonb_object_keys(props) k
   WHERE k IN ('order_id','user_id','email','name','phone','ip','user_agent','cpf','session_id');
  (session_id so passa se CEO tiver aprovado id efemero - G01-VALIDATION §7.5.)
- Nomes fora da allowlist (10 do contrato §4): query do G01-VALIDATION §5 = 0.
- Colunas/FK: somente id,name,path,props,created_at (+is_test server-side se houver);
  nenhuma FK p/ cinema_orders/cinema_users; nenhum IP/UA/cookie gravado.

## 2. Contrato (matriz EVENT-CONTRACT §11, adaptada a decisao CEO item 7)
- Valido -> 20x sem corpo; path /reserva/<uuid> gravado /reserva/:id.
- name desconhecido / prop extra / tipo errado: conforme decisao (204 descarta
  ou 400 literal) - nada gravado alem do evento sanitizado.
- Corpus >1KB -> 413; origem errada -> 403; JSON malformado -> 400.
- 61o evento/15min mesma identidade -> 429.
- DNT=1 (cliente GT-FE-07): nenhum request (inspecionar rede/playwright QA).

## 3. Retencao RF-5
- Seed: INSERT linha com created_at = now()-91d; POST evento valido;
  SELECT: linha seed ausente (purge na insercao). Repetir p/ linha de 89d (fica).

## 4. Painel/agregado (GT-DA-01, se entregue junto)
- Celula screening_id com <5 eventos nao aparece (HAVING>=5); CSV so agregado;
  reconciliacao reservation_created x cinema_orders <=5% (dados).

## 5. Aceite
- Todos itens OK -> Seguranca assina GT-SEC-01 em AUDIT.md + relatorio.
- Qualquer PII ou retencao falha -> volta ao Backend com a query que prova.
