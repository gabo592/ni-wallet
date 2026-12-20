import { describe, expect, it } from 'vitest';
import { Constants } from '../types';
describe('Database constants', () => {
  it('exposes the supported account currencies', () => {
    expect(Constants.public.Enums.account_currency).toEqual(['NIO', 'USD']);
  });
});
