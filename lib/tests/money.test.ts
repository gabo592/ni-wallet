import { it, describe, expect } from 'vitest';
import { parseCents, money, decimal } from '../money';
describe('exact money', () => {
  it('parses both separators and formats signed totals', () => {
    expect(parseCents('0.10') + parseCents('0,2')).toBe(30);
    expect(parseCents('7')).toBe(700);
    expect(money(parseCents('999999999999.99'), 'USD')).toBe(
      'US$ 999,999,999,999.99',
    );
    expect(money(-1, 'NIO')).toBe('−C$ 0.01');
    expect(decimal(2)).toBe('0.02');
  });
});
