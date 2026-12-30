import { describe, it, expect } from 'vitest';
import { schema, available, nextMonthlyDate } from '../schemas';
const card = {
  kind: 'card',
  id: crypto.randomUUID(),
  name: 'Viajes',
  brand: 'visa',
  currency: 'USD',
  limit: '3000',
};
describe('credit cards', () => {
  it('validates the optional billing details of an edit', () => {
    const draft = {
      ...card,
      kind: 'edit',
      nextCutoff: '2027-01-15',
      nextPayment: '2027-02-05',
      reportedUsd: '0',
      reportedNio: '23,90',
    };
    expect(schema.safeParse(draft).success).toBe(true);
    expect(
      schema.safeParse({ ...draft, nextPayment: '2027-01-14' }).success,
    ).toBe(true);
    expect(schema.safeParse({ ...draft, reportedNio: '23.123' }).success).toBe(
      false,
    );
    expect(
      schema.safeParse({ ...draft, nextCutoff: '2027-02-29' }).success,
    ).toBe(false);
  });
  it('rejects new transfers and inconsistent same-currency amounts', () => {
    const id = crypto.randomUUID();
    const draft = {
      id,
      kind: 'transfer',
      origin: id,
      destination: id,
      description: '',
      originalCurrency: 'USD',
      postedCurrency: 'USD',
      original: '5',
      posted: '6',
      date: '2025-01-15',
    };
    expect(schema.safeParse(draft).success).toBe(false);
    const payment = schema.safeParse({ ...draft, kind: 'payment', card: id });
    expect(payment.error?.issues.map((issue) => issue.path[0])).toEqual([
      'posted',
    ]);
  });
  it.each(['', '0007', undefined])('accepts optional suffix %s', (lastFour) =>
    expect(schema.safeParse({ ...card, lastFour }).success).toBe(true),
  );
  it.each(['123', '12345', '12a4', ' 001', '1234567890123456'])(
    'rejects invalid suffix %s',
    (lastFour) =>
      expect(schema.safeParse({ ...card, lastFour }).success).toBe(false),
  );
  it.each(['', undefined, 'invalid'])(
    'requires a supported brand %s',
    (brand) => expect(schema.safeParse({ ...card, brand }).success).toBe(false),
  );
  it('values both debts against a single limit', () => {
    const c = {
      ...card,
      currency: 'USD',
      brand: 'visa',
      last_four: null,
      limit_cents: 300000,
      usd: '60000',
      nio: '1460000',
    } as const;
    expect(available(c, '36.50')).toBe(BigInt(200000));
    expect(available(c, '')).toBeNull();
    expect(available({ ...c, currency: 'NIO' }, '36')).toBe(BigInt(-3320000));
    expect(available({ ...c, nio: '0' }, '')).toBe(BigInt(240000));
  });
});

describe('nextMonthlyDate', () => {
  it.each([
    [null, '2026-12-20', null],
    ['2025-01-06', '2026-12-20', '2027-01-06'],
    ['2025-01-27', '2026-12-20', '2026-12-27'],
    ['2025-01-20', '2026-12-20', '2026-12-20'],
    ['2025-01-31', '2028-02-01', '2028-02-29'],
    ['2025-01-31', '2027-02-28', '2027-02-28'],
    ['2025-01-31', '2027-03-01', '2027-03-31'],
  ])('projects %s from %s', (anchor, today, expected) =>
    expect(nextMonthlyDate(anchor, today!)).toBe(expected),
  );
});
