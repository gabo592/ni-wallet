import { describe, expect, it, vi } from 'vitest';
import { createBrowserClient } from '@supabase/ssr';
import { createClient } from '../client';

vi.mock('@supabase/ssr', () => ({ createBrowserClient: vi.fn() }));

describe('client', () => {
  it('creates a browser client using the publishable key', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
    const client = { auth: {} };
    vi.mocked(createBrowserClient).mockReturnValue(
      client as ReturnType<typeof createBrowserClient>,
    );
    expect(createClient()).toBe(client);
    expect(createBrowserClient).toHaveBeenCalledWith(
      'https://test.supabase.co',
      'sb_publishable_test',
    );
  });
});
