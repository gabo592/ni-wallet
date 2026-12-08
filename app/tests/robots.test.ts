import { describe, expect, it, vi } from 'vitest';

describe('robots', () => {
  it.each([true, false])(
    'publishes rules according to the indexing policy: %s',
    async (indexable) => {
      vi.resetModules();
      vi.doMock('@/lib/site', () => ({
        site: { indexable, url: 'https://wallet.example' },
      }));
      const { default: robots } = await import('../robots');
      expect(robots()).toEqual(
        indexable
          ? {
              rules: { userAgent: '*', allow: '/' },
              sitemap: 'https://wallet.example/sitemap.xml',
            }
          : { rules: { userAgent: '*', disallow: '/' } },
      );
    },
  );
});
