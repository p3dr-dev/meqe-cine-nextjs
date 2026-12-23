import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prefillBuyerFields } from '../lib/shared/buyer-prefill';

const empty = { name: '', phone: '', email: '' };
const account = { name: 'Maria Silva', email: 'maria@example.com', phone: '14999998888' };

test('prefill: completa os campos vazios com os dados da conta', () => {
  assert.deepEqual(prefillBuyerFields(empty, account), {
    name: 'Maria Silva',
    phone: '(14) 99999-8888',
    email: 'maria@example.com',
  });
});

test('prefill: não sobrescreve o que o cliente digitou', () => {
  const typed = { name: 'João', phone: '(11) 98888-7777', email: 'joao@example.com' };
  assert.deepEqual(prefillBuyerFields(typed, account), typed);
});

test('prefill: conta sem telefone mantém o campo vazio', () => {
  assert.equal(prefillBuyerFields(empty, { ...account, phone: null }).phone, '');
});

test('prefill: preenche só o que falta', () => {
  assert.deepEqual(prefillBuyerFields({ name: 'João', phone: '', email: '' }, account), {
    name: 'João',
    phone: '(14) 99999-8888',
    email: 'maria@example.com',
  });
});
