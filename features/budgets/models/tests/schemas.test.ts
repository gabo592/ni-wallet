import { describe, expect, it } from 'vitest';
import { budgetAmounts, budgetCommand, budgetData } from '../schemas';
import { command, data, monthlyBudget } from './fixtures';

describe('budget schemas', () => {
  it('validates the month, category, currency and positive two-decimal limit', () => {
    expect(
      budgetCommand.parse({ ...command, limit: '999999999999,99' }).limit,
    ).toBe('999999999999,99');
    for (const patch of [
      { month: '0000-12' },
      { month: '2025-13' },
      { month: '2025-01-01' },
      { currency: 'EUR' },
      { categoryId: '' },
      { limit: '0' },
      { limit: '1.005' },
      { limit: '1e3' },
      { limit: '1000000000000' },
    ]) {
      expect(budgetCommand.safeParse({ ...command, ...patch }).success).toBe(
        false,
      );
    }
  });
  it('keeps exact amounts and shows spending below, at, and above the limit', () => {
    expect(budgetAmounts(monthlyBudget)).toMatchObject({
      spent: 'C$ 375.00',
      remaining: 'C$ 125.00',
      exceeded: false,
      progress: 75,
    });
    expect(
      budgetAmounts({ ...monthlyBudget, spentCents: '50000' }),
    ).toMatchObject({ remaining: 'C$ 0.00', exceeded: false, progress: 100 });
    const budget = {
      ...monthlyBudget,
      currency: 'USD' as const,
      limitCents: '1',
      spentCents: '9007199254740993',
    };
    expect(budgetData.safeParse({ ...data, budgets: [budget] }).success).toBe(
      true,
    );
    expect(budgetAmounts(budget)).toEqual({
      limit: 'US$ 0.01',
      spent: 'US$ 90,071,992,547,409.93',
      remaining: 'US$ 90,071,992,547,409.92',
      exceeded: true,
      progress: 100,
    });
  });
});
