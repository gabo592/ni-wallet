import { describe, it, expect } from 'vitest';
import { conversion, formSchema, filtersFor, pageSchema } from '../schemas';
import { draft, data } from './fixtures';
describe('transaction validation', () => {
  it('rejects invalid amounts, dates and long descriptions', () => {
    expect(pageSchema.parse(data).rows).toHaveLength(1);
    for (const change of [
      { original: '0' },
      { original: '1.005' },
      { original: '1e3' },
      { date: '2025-02-30' },
      { description: 'a'.repeat(201) },
      { currency: 'USD', rate: '0' },
      { currency: 'USD', source: 'effective', applied: '0' },
      { currency: 'USD', rate: '0.00001' },
    ])
      expect(formSchema.safeParse({ ...draft, ...change }).success).toBe(false);
    expect(
      formSchema.parse({ ...draft, currency: 'USD', rate: '36.6243' }).original,
    ).toBe('10.00');
  });
  it('rounds half up in both directions and preserves real debits', () => {
    expect(conversion(draft).applied).toBe('10.00');
    expect(
      conversion({ ...draft, currency: 'USD', rate: '36,6243' }).applied,
    ).toBe('366.24');
    expect(
      conversion({ ...draft, currency: 'USD', rate: '1.5', original: '0.01' })
        .applied,
    ).toBe('0.02');
    expect(
      conversion({ ...draft, denomination: 'USD', rate: '2', original: '0.01' })
        .applied,
    ).toBe('0.01');
    expect(
      conversion({ ...draft, denomination: 'USD', rate: '' }).applied,
    ).toBe('');
    const real = {
      ...draft,
      currency: 'USD',
      source: 'effective',
      applied: '365.00',
    } as const;
    expect(conversion(real)).toEqual({ rate: '36.5', applied: '365.00' });
    expect(
      conversion({
        ...real,
        currency: 'NIO',
        denomination: 'USD',
        original: '365',
        applied: '10',
      }).rate,
    ).toBe('36.5');
    expect(conversion({ ...real, original: '' }).rate).toBe('');
    expect(conversion({ ...real, applied: 'x' }).rate).toBe('');
  });
  it('keeps dates as calendar days across year and leap boundaries', () => {
    expect(
      filtersFor({ month: '2024-12', page: '2' }, draft.date),
    ).toMatchObject({ end: '2025-01-01', offset: 25 });
    expect(
      filtersFor({ month: '2024-02', day: '2024-02-29' }, draft.date),
    ).toMatchObject({ start: '2024-02-29', end: '2024-03-01' });
    expect(
      filtersFor(
        { month: '2026-02', day: '2024-02-29', account: 'x' },
        draft.date,
      ),
    ).toMatchObject({ month: '2025-01', day: undefined, account: undefined });
  });
});
