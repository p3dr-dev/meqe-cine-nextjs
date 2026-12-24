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

/** Canal de teste local: guarda as mensagens em memoria para testes/dev validarem E1-E7 sem SMTP. */
export class FakePasswordResetEmailAdapter implements PasswordResetEmailAdapter {
  readonly sent: PasswordResetEmail[] = [];

  async sendPasswordReset(mail: PasswordResetEmail): Promise<void> {
    this.sent.push({ email: mail.email, resetUrl: mail.resetUrl });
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
