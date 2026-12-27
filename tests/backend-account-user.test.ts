import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {toShapedAccountUser, type AccountUserRow} from '../lib/shared/account-user';

function row(overrides: Partial<AccountUserRow> = {}): AccountUserRow {
  return {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'maria@example.com',
    name: 'Maria Silva',
    phone: '14999999999',
    role: 'customer',
    email_verified_at: null,
    ...overrides,
  };
}

test('F2-2: /me expoe emailVerifiedAt camelCase (ISO ou null), sem snake_case nem segredos', () => {
  const verified = toShapedAccountUser(row({email_verified_at: new Date('2026-12-24T12:00:00.000Z')}));
  assert.equal(verified.emailVerifiedAt, '2026-12-24T12:00:00.000Z');
  assert.equal(toShapedAccountUser(row()).emailVerifiedAt, null);
  assert.equal(toShapedAccountUser(row({email_verified_at: '2026-12-24T12:00:00Z'})).emailVerifiedAt, '2026-12-24T12:00:00.000Z');
  assert.equal(toShapedAccountUser(row({email_verified_at: 'data-invalida'})).emailVerifiedAt, null);
  assert.deepEqual(Object.keys(verified).sort(), ['email', 'emailVerifiedAt', 'id', 'name', 'phone', 'role']);
});

test('F2-2 estrutura: SELECTs de conta leem email_verified_at e /me devolve o usuario moldado', () => {
  const accounts = readFileSync(new URL('../lib/server/accounts.ts', import.meta.url), 'utf8');
  assert.ok(accounts.includes('users.email_verified_at AS email_verified_at'));
  assert.ok(accounts.includes('emailVerifiedAt: string | null'));
  assert.ok(accounts.includes('toShapedAccountUser(result.rows[0])'));
  const meRoute = readFileSync(new URL('../app/api/auth/me/route.ts', import.meta.url), 'utf8');
  assert.ok(meRoute.includes('getUserFromRequest(request)'));
});
