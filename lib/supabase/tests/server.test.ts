import { describe, beforeEach, expect, it, vi } from 'vitest';
import { createServerClient, type CookieMethodsServer } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { io } from 'next/cache';
import { createClient } from '../server';

vi.mock('@supabase/ssr', () => ({ createServerClient: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('next/cache', () => ({ io: vi.fn() }));

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://test.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
  vi.mocked(io).mockResolvedValue(undefined);
});

describe('server', () => {
  it('waits for request-time IO before initializing Auth even when cookies are available', async () => {
    let resume!: () => void;
    vi.mocked(io).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resume = resolve;
        }),
    );
    vi.mocked(cookies).mockResolvedValue({
      getAll: () => [],
      set: vi.fn(),
    } as unknown as Awaited<ReturnType<typeof cookies>>);
    const pendingClient = createClient();
    expect(io).toHaveBeenCalledOnce();
    expect(cookies).not.toHaveBeenCalled();
    expect(createServerClient).not.toHaveBeenCalled();
    resume();
    await pendingClient;
    expect(cookies).toHaveBeenCalledOnce();
    expect(createServerClient).toHaveBeenCalledOnce();
  });
  it('reads cookies per request and writes cookies with their options', async () => {
    const store = {
      getAll: vi.fn(() => [{ name: 'session', value: 'old' }]),
      set: vi.fn(),
    };
    vi.mocked(cookies).mockResolvedValue(
      store as unknown as Awaited<ReturnType<typeof cookies>>,
    );
    let adapter: CookieMethodsServer;
    vi.mocked(createServerClient).mockImplementation((_url, _key, options) => {
      adapter = options!.cookies as CookieMethodsServer;
      return {} as ReturnType<typeof createServerClient>;
    });
    await createClient();
    expect(adapter!.getAll()).toEqual([{ name: 'session', value: 'old' }]);
    adapter!.setAll!(
      [{ name: 'session', value: 'new', options: { httpOnly: true } }],
      {},
    );
    expect(store.set).toHaveBeenCalledWith('session', 'new', {
      httpOnly: true,
    });
    await createClient();
    expect(cookies).toHaveBeenCalledTimes(2);
  });

  it('handles read-only cookies in Server Components', async () => {
    vi.mocked(cookies).mockResolvedValue({
      getAll: () => [],
      set: () => {
        throw new Error('read only');
      },
    } as unknown as Awaited<ReturnType<typeof cookies>>);
    vi.mocked(createServerClient).mockImplementation((_url, _key, options) => {
      expect(() =>
        (options!.cookies as CookieMethodsServer).setAll!(
          [{ name: 'session', value: 'new', options: {} }],
          {},
        ),
      ).not.toThrow();
      return {} as ReturnType<typeof createServerClient>;
    });
    await createClient();
  });
});
