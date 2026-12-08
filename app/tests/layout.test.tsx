import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/font/google', () => ({
  Geist: () => ({ variable: 'geist-sans' }),
  Geist_Mono: () => ({ variable: 'geist-mono' }),
  Inter: () => ({ variable: 'inter' }),
}));
vi.mock('../globals.css', () => ({}));
vi.mock('@vercel/analytics/next', () => ({ Analytics: () => null }));
vi.mock('@vercel/speed-insights/next', () => ({ SpeedInsights: () => null }));

describe('RootLayout', () => {
  it.each([undefined, 'https://wallet.example'])(
    'generates metadata consistent with the domain %s',
    async (url) => {
      vi.resetModules();
      vi.doMock('@/lib/site', () => ({
        site: {
          name: 'Ni Wallet',
          title: 'Ni Wallet | Finanzas',
          description: 'Finanzas personales',
          themeColor: '#32ad57',
          url,
          indexable: Boolean(url),
        },
      }));
      const { default: Layout, metadata, viewport } = await import('../layout');
      expect(metadata.robots).toEqual({
        index: Boolean(url),
        follow: Boolean(url),
      });
      expect(
        metadata.metadataBase instanceof URL
          ? metadata.metadataBase.origin
          : metadata.metadataBase,
      ).toBe(url);
      expect(metadata.alternates?.canonical).toBe(url);
      expect(metadata.openGraph).toMatchObject({
        siteName: 'Ni Wallet',
        locale: 'es_NI',
      });
      if (url) {
        expect(metadata.openGraph).toMatchObject({
          url,
          images: [
            {
              url: '/images/social.png',
              width: 1200,
              height: 630,
              alt: 'Ni Wallet — Finanzas personales',
            },
          ],
        });
        expect(metadata.twitter).toMatchObject({
          images: ['/images/social.png'],
        });
      } else {
        expect(metadata.openGraph).not.toHaveProperty('images');
        expect(metadata.twitter).not.toHaveProperty('images');
      }
      expect(viewport).toMatchObject({
        themeColor: '#32ad57',
        initialScale: 1,
      });
      const html = renderToStaticMarkup(
        <Layout params={Promise.resolve({})}>
          <main>Contenido</main>
        </Layout>,
      );
      expect(html).toContain('lang="es"');
      expect(html).toContain('Contenido');
    },
  );
});
