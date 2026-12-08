import { describe, expect, it } from 'vitest';
import { cn } from '../utils';

describe('utils', () => {
  it('combines conditional classes and resolves Tailwind conflicts', () => {
    expect(cn('px-2', false && 'hidden', 'px-4', { 'font-bold': true })).toBe(
      'px-4 font-bold',
    );
  });
});
