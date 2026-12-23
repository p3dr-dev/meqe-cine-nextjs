import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accountListQuery, adminOrdersQuery, auditCsvQuery, auditListQuery, hasMoreAccounts, mergePage, remainingAccounts, userOrdersQuery } from '../lib/shared/pagination';

const conta = (id: string) => ({ id, name: 'Conta ' + id, email: id + '@example.com', role: 'customer' });

test('paginação: junta páginas sem duplicar contas', () => {
  const loaded = [conta('a'), conta('b')];
  const merged = mergePage(loaded, [conta('b'), conta('c')]);
  assert.deepEqual(merged.map((item) => item.id), ['a', 'b', 'c']);
});

test('paginação: pedidos repetidos entre páginas não duplicam', () => {
  const page1 = [{ id: 'p1' }, { id: 'p2' }];
  const page2 = [{ id: 'p2' }, { id: 'p3' }];
  assert.deepEqual(mergePage(page1, page2).map((item) => item.id), ['p1', 'p2', 'p3']);
});

test('paginação: página vazia mantém a lista atual', () => {
  const loaded = [conta('a')];
  assert.deepEqual(mergePage(loaded, []), loaded);
});

test('paginação: monta a URL da listagem só com os filtros ativos', () => {
  assert.equal(accountListQuery({ limit: 25, offset: 0 }), '/api/admin/contas?limite=25&offset=0');
  assert.equal(
    accountListQuery({ limit: 25, offset: 50, query: '  maria ', role: 'admin' }),
    '/api/admin/contas?limite=25&offset=50&q=maria&role=admin',
  );
  assert.equal(accountListQuery({ limit: 10, offset: 0, query: '   ', role: 'all' }), '/api/admin/contas?limite=10&offset=0');
  assert.equal(
    accountListQuery({ limit: 10, offset: 0, query: 'a&b' }),
    '/api/admin/contas?limite=10&offset=0&q=a%26b',
  );
  assert.equal(
    accountListQuery({ limit: 10, offset: 0, role: 'admin', sort: 'name' }),
    '/api/admin/contas?limite=10&offset=0&role=admin&sort=name',
  );
  assert.equal(accountListQuery({ limit: 10, offset: 0, sort: 'recent' }), '/api/admin/contas?limite=10&offset=0');
});

test('paginação: monta a URL dos pedidos do painel', () => {
  assert.equal(adminOrdersQuery({ limit: 50, offset: 0 }), '/api/admin/pedidos?limite=50&offset=0');
  assert.equal(
    adminOrdersQuery({ limit: 50, offset: 50, query: 'Maria', status: 'held' }),
    '/api/admin/pedidos?limite=50&offset=50&q=Maria&status=held',
  );
  assert.equal(adminOrdersQuery({ limit: 50, offset: 0, query: ' ', status: 'all' }), '/api/admin/pedidos?limite=50&offset=0');
  assert.equal(
    adminOrdersQuery({ limit: 50, offset: 0, screeningId: '20-12-2026-19h30' }),
    '/api/admin/pedidos?limite=50&offset=0&screeningId=20-12-2026-19h30',
  );
  assert.equal(adminOrdersQuery({ limit: 50, offset: 0, sort: 'recent' }), '/api/admin/pedidos?limite=50&offset=0');
  assert.equal(adminOrdersQuery({ limit: 50, offset: 50, sort: 'value-asc' }), '/api/admin/pedidos?limite=50&offset=50&sort=value-asc');
  assert.equal(
    adminOrdersQuery({ limit: 50, offset: 0, from: '2026-12-20', to: '2026-12-21' }),
    '/api/admin/pedidos?limite=50&offset=0&from=2026-12-20&to=2026-12-21',
  );
});

test('paginação: monta a URL da auditoria', () => {
  assert.equal(auditListQuery({ limit: 20, offset: 0 }), '/api/admin/auditoria?limite=20&offset=0');
  assert.equal(auditListQuery({ limit: 20, offset: 40 }), '/api/admin/auditoria?limite=20&offset=40');
  assert.equal(
    auditListQuery({ limit: 20, offset: 0, action: 'password-reset' }),
    '/api/admin/auditoria?limite=20&offset=0&action=password-reset',
  );
  assert.equal(auditListQuery({ limit: 20, offset: 0, action: 'all' }), '/api/admin/auditoria?limite=20&offset=0');
  assert.equal(
    auditListQuery({ limit: 20, offset: 0, action: 'role-promoted', from: '2026-12-01', to: '2026-12-19' }),
    '/api/admin/auditoria?limite=20&offset=0&action=role-promoted&from=2026-12-01&to=2026-12-19',
  );
  assert.equal(
    auditListQuery({ limit: 20, offset: 20, from: '2026-12-19' }),
    '/api/admin/auditoria?limite=20&offset=20&from=2026-12-19',
  );
});

test('paginação: monta a URL do CSV da auditoria', () => {
  assert.equal(auditCsvQuery({}), '/api/admin/auditoria?format=csv');
  assert.equal(
    auditCsvQuery({ action: 'role-promoted', from: '2026-12-01', to: '2026-12-19' }),
    '/api/admin/auditoria?format=csv&action=role-promoted&from=2026-12-01&to=2026-12-19',
  );
  assert.equal(auditCsvQuery({ action: 'all' }), '/api/admin/auditoria?format=csv');
});

test('paginação: monta a URL das reservas da conta', () => {
  assert.equal(userOrdersQuery({ limit: 10, offset: 0 }), '/api/minhas-reservas?limite=10&offset=0');
  assert.equal(userOrdersQuery({ limit: 10, offset: 30 }), '/api/minhas-reservas?limite=10&offset=30');
  assert.equal(
    userOrdersQuery({ limit: 10, offset: 0, status: 'cancelled' }),
    '/api/minhas-reservas?limite=10&offset=0&status=cancelled',
  );
  assert.equal(userOrdersQuery({ limit: 10, offset: 0, status: 'all' }), '/api/minhas-reservas?limite=10&offset=0');
});

test('paginação: indica se ainda há contas e quantas faltam', () => {
  assert.equal(hasMoreAccounts(25, 51), true);
  assert.equal(hasMoreAccounts(51, 51), false);
  assert.equal(remainingAccounts(25, 51), 26);
  assert.equal(remainingAccounts(60, 51), 0);
});
