import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { AppError } from './errors';

/** Adapter de envio de recuperacao (Fatia 1): fake somente fora de producao (RT-10 fail-closed).
 *  O provedor real entra na Fatia 3/4 com a decisao D1 do Fundador; ate la, producao nao envia nada. */
export interface PasswordResetEmail {
  email: string;
  resetUrl: string;
}

export interface PasswordResetEmailAdapter {
  sendPasswordReset(mail: PasswordResetEmail): Promise<void>;
}

/** Outbox legivel pela QA/E2E em dev: JSONL em .local-db/fake-email-outbox.jsonl (gitignored),
 *  ou MEQE_FAKE_EMAIL_OUTBOX quando definido. O token existe so neste canal de teste local. */
export function fakeEmailOutboxPath(): string {
  const configured = process.env.MEQE_FAKE_EMAIL_OUTBOX;
  return configured ? resolve(configured) : join(process.cwd(), '.local-db', 'fake-email-outbox.jsonl');
}

/** Canal de teste local: guarda as mensagens em memoria e no outbox dev para testes/QA validarem E1-E7 sem SMTP.
 *  Falha fechado em producao mesmo se instanciado direto (RT-10 em profundidade). */
export class FakePasswordResetEmailAdapter implements PasswordResetEmailAdapter {
  readonly sent: PasswordResetEmail[] = [];

  async sendPasswordReset(mail: PasswordResetEmail): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new AppError('O envio de e-mail não está configurado.', 'APP_NOT_CONFIGURED', 503);
    }
    this.sent.push({ email: mail.email, resetUrl: mail.resetUrl });
    try {
      const outboxPath = fakeEmailOutboxPath();
      mkdirSync(dirname(outboxPath), { recursive: true });
      appendFileSync(outboxPath, JSON.stringify({ email: mail.email, resetUrl: mail.resetUrl, at: new Date().toISOString() }) + '\n', 'utf8');
    } catch {
      console.error('[email-fake] Falha ao gravar outbox local.');
    }
  }
}

export const fakePasswordResetEmailAdapter = new FakePasswordResetEmailAdapter();

export function getPasswordResetEmailAdapter(): PasswordResetEmailAdapter {
  if (process.env.NODE_ENV === 'production') {
    throw new AppError('O envio de e-mail não está configurado.', 'APP_NOT_CONFIGURED', 503);
  }
  return fakePasswordResetEmailAdapter;
}

/** Link com token no fragmento (RT-01): nunca vai ao servidor/log/referrer; a tela limpa a URL e posta o token. */
export function passwordResetLink(token: string): string {
  let origin = '';
  const configured = process.env.APP_BASE_URL;
  if (configured) {
    try { origin = new URL(configured).origin; } catch { origin = ''; }
  }
  return origin + '/redefinir#t=' + token;
}
