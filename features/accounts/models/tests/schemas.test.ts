import { describe, it, expect } from 'vitest';
import { formSchema, commandSchema } from '../schemas';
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
describe('account input', () => {
  it.each(['', '-1', '1.001', '1000000000000', '1e3', '1,000.00'])(
    'rejects invalid amount %s',
    (amount) => {
      expect(formSchema.safeParse({ ...account, amount }).success).toBe(false);
    },
  );
  it('limits names, currencies and amounts', () => {
    const valid = {
      ...account,
      amount: '999999999999.99',
      name: 'a'.repeat(60),
    };
    expect(formSchema.parse(valid).amount).toBe(valid.amount);
    for (const change of [
      { name: ' ' },
      { name: 'a'.repeat(61) },
      { currency: 'EUR' },
    ])
      expect(formSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
  it('strips immutable fields from edits', () => {
    expect(commandSchema.parse({ ...account, action: 'edit' })).toEqual({
      id: account.id,
      name: 'Caja',
      kind: 'cash',
      icon: 'wallet',
      color: 'green',
      action: 'edit',
    });
  });
});
