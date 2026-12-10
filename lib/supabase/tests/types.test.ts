import { describe, expect, it } from 'vitest';
import { Constants } from '../types';
describe('Database constants', () => {
  it('exposes no enum values for the current public schema', () => {
    expect(Constants.public.Enums).toEqual({});
  });
});
