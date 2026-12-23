import { csvCell } from './csv';

/** Rótulos das ações registradas na auditoria de contas. */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  'password-reset': 'Redefinição de senha',
  'account-created': 'Conta de administrador criada',
  'role-promoted': 'Conta promovida a administrador',
  'role-demoted': 'Conta rebaixada a cliente',
  'sessions-revoked': 'Sessões encerradas pela equipe',
  'account-deleted': 'Conta excluída pela equipe',
};

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

export interface CsvAuditEntry {
  createdAt: string;
  action: string;
  actor: string;
  targetName: string;
  targetEmail: string;
}

export const AUDIT_CSV_HEADER = ['data', 'acao', 'autor', 'conta', 'email'] as const;

/** CSV da auditoria de contas, no mesmo formato do resto do painel (separador ; e BOM UTF-8). */
export function auditToCsv(entries: ReadonlyArray<CsvAuditEntry>): string {
  const rows = entries.map((entry) => [
    entry.createdAt,
    auditActionLabel(entry.action),
    entry.actor,
    entry.targetName,
    entry.targetEmail,
  ]);
  const body = [AUDIT_CSV_HEADER, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
  return '\uFEFF' + body;
}
