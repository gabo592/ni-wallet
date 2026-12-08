// @vitest-environment node
import { describe, beforeEach, expect, it, vi } from 'vitest';
import { createServerClient, type CookieMethodsServer } from '@supabase/ssr';
import { NextRequest } from 'next/server';
import { updateSession } from '../proxy';

vi.mock('@supabase/ssr', () => ({ createServerClient: vi.fn() }));

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://test.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
});

describe('proxy', () => {
  it('propagates refreshed cookies to the request and response and prevents session caching', async () => {
    const request = new NextRequest('https://wallet.example/dashboard', {
      headers: { cookie: 'session=old' },
    });
    const getClaims = vi.fn();
    vi.mocked(createServerClient).mockImplementation((_url, _key, options) => {
      const adapter = options!.cookies as CookieMethodsServer;
      expect(adapter.getAll()).toContainEqual({
        name: 'session',
        value: 'old',
      });
      getClaims.mockImplementation(async () => {
        adapter.setAll!(
          [
            {
              name: 'session',
              value: 'new',
              options: { httpOnly: true, path: '/' },
            },
          ],
          {
            'Cache-Control': 'private, no-store',
            Expires: '0',
            Pragma: 'no-cache',
          },
        );
        return { data: { claims: {} }, error: null };
      });
      return { auth: { getClaims } } as unknown as ReturnType<
        typeof createServerClient
      >;
    });
    const response = await updateSession(request);
    expect(getClaims).toHaveBeenCalledOnce();
    expect(request.cookies.get('session')?.value).toBe('new');
    expect(response.cookies.get('session')).toMatchObject({
      value: 'new',
      httpOnly: true,
    });
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(response.headers.get('expires')).toBe('0');
    expect(response.headers.get('pragma')).toBe('no-cache');
  });

  it('continues without creating a session when no token is present', async () => {
    vi.mocked(createServerClient).mockReturnValue({
      auth: {
        getClaims: vi.fn().mockResolvedValue({ data: null, error: null }),
      },
    } as unknown as ReturnType<typeof createServerClient>);
    const response = await updateSession(
      new NextRequest('https://wallet.example/dashboard'),
    );
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.cookies.getAll()).toEqual([]);
  });
});
