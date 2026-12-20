import { describe, it, expect } from 'vitest';
import { totals } from '../money';
const account = {
  id: '30000000-0000-4000-8000-000000000003',
  name: 'Caja',
  kind: 'cash',
  icon: 'wallet',
  color: 'green',
  currency: 'NIO',
  balance_cents: '10',
  archived: false,
} as const;
describe('account balances', () => {
  it('separates currencies, ignores archived accounts and sums beyond safe integers', () => {
    const rows = Array.from({ length: 100 }, () => ({
      ...account,
      balance_cents: '99999999999999',
    }));
    expect(
      totals([
        ...rows,
        { ...account, currency: 'USD' },
        { ...account, archived: true },
      ]),
    ).toEqual({ NIO: BigInt('9999999999999900'), USD: BigInt(10) });
  });
});
