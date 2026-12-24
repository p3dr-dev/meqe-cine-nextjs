/** Token opaco de recuperacao/verificacao (RT-01/06 do parecer GT-SEC): geracao e hash puros.
 *  Uso restrito ao servidor; o token cru nunca e gravado, so o SHA-256 hex da string enviada. */
import { createHash, randomBytes } from 'node:crypto';

export type AuthTokenPurpose = 'password_reset' | 'email_verify';

export const PASSWORD_RESET_TTL_MS = 30 * 60_000;
export const EMAIL_VERIFY_TTL_MS = 7 * 24 * 3_600_000;

export function authTokenTtlMs(purpose: AuthTokenPurpose): number {
  return purpose === 'password_reset' ? PASSWORD_RESET_TTL_MS : EMAIL_VERIFY_TTL_MS;
}

/** 256 bits em base64url: 43 caracteres (RT pergunta 6 aprovado). */
export function generateAuthToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashAuthToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export function normalizeEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}
