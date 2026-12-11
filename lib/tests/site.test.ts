import { describe, expect, it, vi } from 'vitest';

describe('site', () => {
  it.each([
    [undefined, undefined, undefined, undefined, false],
    [
      undefined,
      'ni-wallet.vercel.app',
      'production',
      'https://ni-wallet.vercel.app',
      true,
    ],
    [undefined, 'wallet.example', 'production', 'https://wallet.example', true],
    [
      'http://localhost:3000/path',
      undefined,
      undefined,
      'http://localhost:3000',
      true,
    ],
    [
      undefined,
      'ni-wallet.vercel.app',
      'preview',
      'https://ni-wallet.vercel.app',
      false,
    ],
    [
      undefined,
      'ni-wallet.vercel.app',
      'development',
      'https://ni-wallet.vercel.app',
      false,
    ],
    [
      'https://custom.example/path',
      'ni-wallet.vercel.app',
      'production',
      'https://custom.example',
      true,
    ],
    [
      'https://custom.example',
      undefined,
      undefined,
      'https://custom.example',
      true,
    ],
    [
      'https://custom.example',
      undefined,
      'preview',
      'https://custom.example',
      false,
    ],
    [
      '',
      'ni-wallet.vercel.app',
      'production',
      'https://ni-wallet.vercel.app',
      true,
    ],
  ])(
    'resolves the URL and indexing policy (%s, %s, %s)',
    async (override, domain, env, url, indexable) => {
      vi.resetModules();
      vi.stubEnv('SITE_URL', override);
      vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', domain);
      vi.stubEnv('VERCEL_ENV', env);
      const { site } = await import('../site');
      expect(site).toMatchObject({ url, indexable, name: 'Ni Wallet' });
    },
  );

  it('rejects an invalid explicit domain', async () => {
    vi.resetModules();
    vi.stubEnv('SITE_URL', 'invalid-url');
    await expect(import('../site')).rejects.toThrow();
  });
  it.each([
    'data:text/plain,test',
    'ftp://wallet.example',
    'javascript:void(0)',
  ])('rejects a non-HTTP site URL: %s', async (url) => {
    vi.resetModules();
    vi.stubEnv('SITE_URL', url);
    await expect(import('../site')).rejects.toThrow(
      'The site URL must use HTTP or HTTPS.',
    );
  });
});
