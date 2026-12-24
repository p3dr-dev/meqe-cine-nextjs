# Parecer tecnico - SPEC-S3 Retencao LGPD (Suporte)
Revisor: Seguranca | Data: 2026-12-24 | Natureza: TECNICO, nao juridico (validacao
juridica/DPO e do fundador/Ceo; Financeiro valida o bloco fiscal).
Fonte: company/suporte/SPEC-S3-RETENCAO-LGPD-PROPOSTA.md + evidencia de codigo
(migrations, jobs de expiracao, backups). Veredito por linha:

| Categoria | Veredito | Ajuste tecnico |
|---|---|---|
| Hash origem + contadores antiabuso (24h) | APROVAR | Ja implementado: purge >24h na expiracao/uso (booking/security). |
| Sessoes de conta (8h/logout/troca) | APROVAR | Ja implementado; limpeza de expiradas so na criacao - ok. |
| Conta/perfil ate exclusao | APROVAR COM AJUSTE | Sem anonimizacao automatica por inatividade agora: nao ha canal de aviso (e-mail pendente) e excluir conta ativa dormante gera suporte. Fica: ate exclusao sob demanda; inatividade longa apenas marca/metrica interna. Revisitar apos provedor de e-mail. |
| Dados pessoais em pedidos | APROVAR DESENHO, CONDICIONAR IMPLEMENTACAO | "sessao + 90 dias -> anonymizar campos pessoais" (espelhar deleteOwnAccount: buyer_name='Conta excluida', phone='', email NULL, user_id NULL) e o metodo certo. HOJE NAO EXISTE job: pedidos antigos mantem PII indefinidamente. Exige tarefa Backend (job diário idempotente sobre pedidos terminais/expirados ha >90d) ANTES de publicar o numero. |
| Bloco fiscal do pedido (itens/valores/status/datas) | SEM OBJECAO TECNICA | Apos anonimizar PII, manter bloco 5 anos e decisao do Financeiro/juridico. Tecnicamente: linha anonimizada nao identifica pessoa; apagar ao fim do prazo fiscal definido. Nao publicar "5 anos" ate Financeiro confirmar. |
| Protocolo LGPD | APROVAR COM AJUSTE | Minimizado desde o registro: data/canal( categoria)/tipo/status/desfecho + id do protocolo; SEM conteudo da peticao e sem documento. Para provar atendimento pode-se guardar hash (HMAC) do e-mail do titular, nao o e-mail em claro. Retencao 5 anos alinhada a defesa, acesso CEO/Security. |
| Registro diario do Suporte | APROVAR | 12 meses bruto -> agregar e descartar; nunca PII (modelo atual ja exige). |

Categorias que a S3 omite (adicionar antes de publicar):
- Auditoria de contas (cinema_account_audit com snapshot nome/e-mail): hoje retencao
  infinita e sobrevive a exclusao. Tecnico: reter snapshot 24 meses; depois
  pseudonimizar (nome -> 'Conta excluida', e-mail -> hash HMAC) mantendo acao/data.
  Exige tarefa Backend; ate la, /privacidade nao deve prometer exclusao total.
- Backups (dumps com PII integral): retencao operacional 7d+4sem (BACKUP-POLICY);
  restore ressuscita PII ja anonimizada no banco vivo. Declarar internamente:
  anonimizer atua no banco vivo; dumps expiram pela politica de backup.
- Eventos G-01 (quando existir): 90 dias (parecer GT-SEC-01).
- Rate limits de reserva/auth: purge 24h ja ocorre nas rotinas de expiracao.

## Frase pronta p/ /privacidade (secao Retencao) - usar SO apos o job existir
"Dados da reserva (nome, telefone e e-mail) sao mantidos ate 90 dias apos a sessao
para conferencia e contato e depois sao apagados dos registros, restando apenas as
informacoes comerciais anonimizadas (itens, valores e datas) pelo prazo fiscal
aplicavel. Codigos de protecao contra abuso sao apagados em 24 horas. Sessoes da
conta expiram em 8 horas. Ao excluir sua conta, seus pedidos sao anonimizados da
mesma forma. Registros de seguranca sobre contas podem guardar nome/e-mail da conta
afetada por ate 24 meses para investigacao de abuso."
Antes do job de 90d existir, manter o texto atual SEM prazo numerico falso.

## Tarefas resultantes (dispatch via CEO)
- Backend: job de anonimizacao sessao+90d (idempotente, log sem PII) + pseudonimizar
  audit snapshot apos 24m. Nao publicar numeros em /privacidade antes.
- Financeiro/juridico (fundador): confirmar prazo do bloco fiscal e base legal.
- Suporte: apos implementacao, FAQ/macros com a frase aprovada; canal formal segue
  pendente do Pedro (BOARD 19:54Z) e nao bloqueia a tabela.
