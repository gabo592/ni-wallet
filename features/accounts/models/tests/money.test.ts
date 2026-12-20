import { describe, it, expect } from 'vitest';
import { parseCents, money, totals } from '../money';
const account = {
  id: '30000000-0000-4000-8000-000000000003',
  name: 'Caja',
  kind: 'cash',
  icon: 'wallet',
  color: 'green',
  currency: 'NIO',
  opening_cents: 10,
  archived: false,
} as const;
describe('account balances', () => {
  it('keeps decimal amounts exact', () => {
    expect(parseCents('0.10') + parseCents('0,2')).toBe(30);
    expect(parseCents('7')).toBe(700);
    expect(money(parseCents('999999999999.99'), 'USD')).toBe(
      'US$ 999,999,999,999.99',
    );
    expect(money(1, 'NIO')).toBe('C$ 0.01');
  });
  it('separates currencies, ignores archived accounts and sums beyond safe integers', () => {
    const rows = Array.from({ length: 100 }, () => ({
      ...account,
      opening_cents: 99999999999999,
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
