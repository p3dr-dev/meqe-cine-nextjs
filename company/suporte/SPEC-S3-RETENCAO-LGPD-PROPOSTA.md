# SPEC-S3 — Proposta de retencao LGPD (para SEGURANCA revisar; Financeiro/CEO validam; Frontend so aplica texto aprovado)

Status: PROPOSTA do Suporte — nao e parecer juridico nem texto vigente. Substitui o vago "prazo comercial definido pelo cinema" de app/privacidade/page.tsx (secao Retencao).
Contexto atual publicado: hash de origem/tentativas 24h; sessoes de conta 8h; conta ate exclusao; pedidos apos exclusao de conta permanecem no historico fiscal SEM dados pessoais; reservas no aparelho ate o cliente remover.

## Tabela proposta (Security marca aprova/ajusta cada linha)
| Categoria | Hoje | Proposta p/ revisao | Descarte |
|---|---|---|---|
| Hash de origem + contadores antiabuso | 24h | MANTER 24h | exclusao automatica |
| Sessoes de conta | 8h/logout/troca | MANTER 8h | expiracao/revogacao |
| Conta (perfil) | ate exclusao | MANTER ate exclusao sob demanda em /conta; revisao Security: inatividade longa -> aviso+anonimizacao? (definir meses, nao inventar no texto) | DELETE ja anonimiza pedidos |
| Dados pessoais em pedido/reserva | "prazo comercial" | Sugestao: ate a sessao + 90 dias (conferencia, contato, reclamacao) -> anonimizacao dos campos pessoais | anonimizar, nao apagar linha fiscal |
| Bloco fiscal do pedido (itens, valores, status, datas) | "historico fiscal" sem prazo | Sugestao inicial: 5 anos alinhado a prescricao fiscal — VALIDAR c/ Financeiro/Security antes | anonimizado/exclusao apos prazo |
| Protocolo LGPD (data/canal/tipo/status, sem conteudo sensivel) | inexistente | Criar no canal formal quando Pedro liberar; guardar prazo definido pela Security (sugestao 5 anos) separado dos dados do titular | minimizado desde o registro |
| Registro diario do Suporte | modelo novo, sem dados pessoais | 12 meses p/ metricas -> agregar e descartar bruto | agregacao |

## Regras de aplicacao
1. Minimizar ja: REGISTRO do Suporte nunca guarda documento, senha, e-mail+nome juntos (RITUAL-DETALHADO).
2. Exclusao de conta mantem comportamento publicado (pedidos anonimizados p/ fins fiscais) — nao prometer apagamento total no atendimento.
3. Direitos fora do self-service: protocolo + prazo art.19 (15 dias; meta interna D+5) em LGPD-CHANNEL.md; canal formal depende do Pedro, tabela nao depende.
4. Suspeita de incidente: INC-1 ao CEO/Security; retencao NUNCA sobrepoe preservacao de evidencia decidida pela Security.

## Entrega esperada da revisao
Security devolve: periodo final por linha + base/fundamento por categoria + metodo de descarte + frase pronta p/ secao Retencao de /privacidade (com numeros, sem "prazo comercial"). Suporte entao atualiza FAQ/macros; Frontend aplica. Ate la, atendimento usa paragrafo atual sem prometer prazo de pedido que nao existe.
