import type { Draft, Data, Row } from '../schemas';
import { filtersFor } from '../schemas';
const id = '00000000-0000-4000-8000-000000000001';
export const draft: Draft = {
  id,
  account: id,
  category: id,
  kind: 'expense',
  date: '2025-01-15',
  currency: 'NIO',
  denomination: 'NIO',
  description: 'Cena',
  original: '10.00',
  applied: '',
  rate: '',
  reference: '',
  source: 'bcn',
  revision: 0,
};
export const row: Row = {
  ...draft,
  revision: 1,
  original: 1000,
  applied: 1000,
  source: null,
  rate: null,
  reference: null,
};
export const data: Data = {
  today: draft.date,
  filters: filtersFor({}, draft.date),
  count: 1,
  rows: [row],
  totals: [{ currency: 'NIO', income: '0', expense: '1000' }],
  accounts: [
    { id, name: 'Caja', archived: false, currency: 'NIO', balance: '5000' },
    {
      id: crypto.randomUUID(),
      name: 'Banco',
      archived: false,
      currency: 'USD',
      balance: '500',
    },
  ],
  categories: [
    {
      id,
      name: 'Comida',
      archived: false,
      kind: 'expense',
      color: 'green',
      icon: 'food',
    },
    {
      id: crypto.randomUUID(),
      name: 'Ventas',
      archived: false,
      kind: 'income',
      color: 'blue',
      icon: 'sales',
    },
  ],
};
