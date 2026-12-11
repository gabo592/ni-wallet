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
  it.each([true, false])(
    'preserves earlier cookies and cache headers across multiple writes (authenticated: %s)',
    async (authenticated) => {
      vi.mocked(createServerClient).mockImplementation(
        (_url, _key, options) =>
          ({
            auth: {
              getClaims: async () => {
                const adapter = options!.cookies as CookieMethodsServer;
                await adapter.setAll!(
                  [
                    {
                      name: 'first',
                      value: 'refreshed',
                      options: { httpOnly: true, path: '/' },
                    },
                  ],
                  {
                    'Cache-Control': 'private, no-store',
                    Expires: '0',
                    Pragma: 'no-cache',
                  },
                );
                await adapter.setAll!(
                  [
                    {
                      name: 'second',
                      value: '',
                      options: { path: '/', maxAge: 0 },
                    },
                  ],
                  {},
                );
                return {
                  data: authenticated
                    ? { claims: { sub: 'verified-user' } }
                    : null,
                  error: null,
                };
              },
            },
          }) as unknown as ReturnType<typeof createServerClient>,
      );
      const request = new NextRequest('https://wallet.example/profile');
      const response = await updateSession(request);
      expect(response.cookies.get('first')).toMatchObject({
        value: 'refreshed',
        httpOnly: true,
      });
      expect(response.cookies.get('second')).toMatchObject({
        value: '',
        maxAge: 0,
      });
      expect(request.cookies.get('first')?.value).toBe('refreshed');
      expect(request.cookies.get('second')?.value).toBe('');
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(response.headers.get('expires')).toBe('0');
      expect(response.headers.get('pragma')).toBe('no-cache');
      expect(response.status).toBe(authenticated ? 200 : 307);
    },
  );
  it.each(['/auth', '/auth/login', '/auth/callback'])(
    'allows unauthenticated auth requests: %s',
    async (pathname) => {
      vi.mocked(createServerClient).mockReturnValue({
        auth: {
          getClaims: vi.fn().mockResolvedValue({ data: null, error: null }),
        },
      } as unknown as ReturnType<typeof createServerClient>);
      const response = await updateSession(
        new NextRequest(new URL(pathname, 'https://wallet.example')),
      );
      expect(response.headers.get('x-middleware-next')).toBe('1');
      expect(response.headers.has('location')).toBe(false);
    },
  );

  it('preserves cleared cookies and cache headers on redirects', async () => {
    vi.mocked(createServerClient).mockImplementation((_url, _key, options) => {
      const adapter = options!.cookies as CookieMethodsServer;
      return {
        auth: {
          getClaims: async () => {
            adapter.setAll!(
              [
                {
                  name: 'session',
                  value: '',
                  options: { path: '/', maxAge: 0, httpOnly: true },
                },
              ],
              {
                'Cache-Control': 'private, no-store',
                Expires: '0',
                Pragma: 'no-cache',
              },
            );
            return { data: null, error: null };
          },
        },
      } as unknown as ReturnType<typeof createServerClient>;
    });
    const response = await updateSession(
      new NextRequest('https://wallet.example/?filter=private'),
    );
    expect(response.headers.get('location')).toBe(
      'https://wallet.example/auth/login',
    );
    expect(response.cookies.get('session')).toMatchObject({
      value: '',
      maxAge: 0,
      httpOnly: true,
    });
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(response.headers.get('expires')).toBe('0');
    expect(response.headers.get('pragma')).toBe('no-cache');
  });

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

  it.each(['/', '/accounts', '/authentication', '/login'])(
    'redirects unauthenticated app requests: %s',
    async (pathname) => {
      vi.mocked(createServerClient).mockReturnValue({
        auth: {
          getClaims: vi.fn().mockResolvedValue({ data: null, error: null }),
        },
      } as unknown as ReturnType<typeof createServerClient>);
      const response = await updateSession(
        new NextRequest(new URL(pathname, 'https://wallet.example')),
      );
      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe(
        'https://wallet.example/auth/login',
      );
      expect(response.cookies.getAll()).toEqual([]);
    },
  );
});
