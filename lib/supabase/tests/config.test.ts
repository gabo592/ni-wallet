import { describe, expect, it, vi } from 'vitest';
import { getSupabaseConfig } from '../config';

describe('config', () => {
  it.each([
    [undefined, undefined],
    ['https://test.supabase.co', undefined],
    [undefined, 'sb_publishable_test'],
  ])('rejects incomplete configuration', (url, key) => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', url);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', key);
    expect(getSupabaseConfig).toThrow('Configura NEXT_PUBLIC_SUPABASE_URL');
  });

  it('returns the public configuration', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
    expect(getSupabaseConfig()).toEqual({
      url: 'https://test.supabase.co',
      publishableKey: 'sb_publishable_test',
    });
  });
});
