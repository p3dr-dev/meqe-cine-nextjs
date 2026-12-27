/** Linha de cinema_users -> usuario exposto nas APIs de conta (F2-2): camelCase, sem segredos.
 *  emailVerifiedAt expoe a coluna email_verified_at (migration 0011) como ISO-8601 ou null. */
export interface AccountUserRow {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: 'admin' | 'customer';
  email_verified_at: Date | string | null;
}

export interface ShapedAccountUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: 'admin' | 'customer';
  emailVerifiedAt: string | null;
}

export function toShapedAccountUser(row: AccountUserRow): ShapedAccountUser {
  const verified = row.email_verified_at ? new Date(row.email_verified_at) : null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    role: row.role,
    emailVerifiedAt: verified && !Number.isNaN(verified.getTime()) ? verified.toISOString() : null,
  };
}
