import { describe, it, expect } from 'vitest';
import { formSchema, commandSchema } from '../schemas';
const fields = {
  name: '  Café ',
  kind: 'expense',
  icon: 'food',
  color: 'green',
};
describe('category validation', () => {
  it('trims names and enforces length and valid choices', () => {
    expect(formSchema.parse(fields).name).toBe('Café');
    expect(
      formSchema.safeParse({ ...fields, name: 'a'.repeat(60) }).success,
    ).toBe(true);
    for (const change of [
      { name: ' ' },
      { name: 'a'.repeat(61) },
      { kind: 'transfer' },
      { icon: 'missing' },
      { color: 'red' },
    ])
      expect(formSchema.safeParse({ ...fields, ...change }).success).toBe(
        false,
      );
  });
  it('rejects invalid ids and strips protected fields', () => {
    const edit = {
      ...fields,
      action: 'edit',
      id: crypto.randomUUID(),
      user_id: 'other',
    };
    expect(commandSchema.parse(edit)).toEqual({
      id: edit.id,
      action: 'edit',
      name: 'Café',
      icon: 'food',
      color: 'green',
    });
    expect(commandSchema.safeParse({ ...edit, id: 'invalid' }).success).toBe(
      false,
    );
  });
});
