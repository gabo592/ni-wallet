import { describe, expect, it, vi } from 'vitest';

describe('sitemap', () => {
  it.each([
    [true, 'https://wallet.example'],
    [false, 'https://wallet.example'],
    [false, undefined],
    [true, undefined],
  ])(
    'only publishes configured and indexable URLs: %s %s',
    async (indexable, url) => {
      vi.resetModules();
      vi.doMock('@/lib/site', () => ({ site: { indexable, url } }));
      const { default: sitemap } = await import('../sitemap');
      expect(sitemap()).toEqual(
        indexable && url
          ? [{ url, changeFrequency: 'monthly', priority: 1 }]
          : [],
      );
    },
  );
});
