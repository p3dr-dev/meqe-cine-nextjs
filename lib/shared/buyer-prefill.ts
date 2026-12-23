import { formatPhone } from './rules';

export interface BuyerFields {
  name: string;
  phone: string;
  email: string;
}

export interface AccountContact {
  name: string;
  email: string;
  phone: string | null;
}

/**
 * Completa os dados do comprador com os da conta logada.
 * Campos já preenchidos (digitados pelo cliente) têm prioridade e não são sobrescritos.
 */
export function prefillBuyerFields(current: BuyerFields, account: AccountContact): BuyerFields {
  return {
    name: current.name || account.name,
    phone: current.phone || (account.phone ? formatPhone(account.phone) : ''),
    email: current.email || account.email,
  };
}
