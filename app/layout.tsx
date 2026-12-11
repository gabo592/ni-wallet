import type { Metadata, Viewport } from 'next';
import { site } from '@/lib/site';
import { PwaRegistration } from './pwa-registration';
import { Geist, Geist_Mono, Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { cn } from '@/lib/utils';
import { Providers } from './providers';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  ...(site.url && { metadataBase: new URL(site.url) }),
  applicationName: site.name,
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  category: 'finance',
  ...(site.url && { alternates: { canonical: site.url } }),
  robots: { index: site.indexable, follow: site.indexable },
  openGraph: {
    type: 'website',
    locale: 'es_NI',
    siteName: site.name,
    title: site.title,
    description: site.description,
    ...(site.url && {
      url: site.url,
      images: [
        {
          url: '/images/social.png',
          width: 1200,
          height: 630,
          alt: 'Ni Wallet — Finanzas personales',
        },
      ],
    }),
  },
  twitter: {
    card: 'summary_large_image',
    title: site.title,
    description: site.description,
    ...(site.url && { images: ['/images/social.png'] }),
  },
  icons: {
    icon: [
      { url: '/images/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/images/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [
      {
        url: '/images/apple-icon-180x180.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
  appleWebApp: { capable: true, title: site.name, statusBarStyle: 'default' },
  formatDetection: { telephone: false },
  other: { 'msapplication-config': '/docs/browserconfig.xml' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: site.themeColor },
    { media: '(prefers-color-scheme: dark)', color: site.darkThemeColor },
  ],
  colorScheme: 'light dark',
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={cn(
        'h-full',
        'antialiased',
        geistSans.variable,
        geistMono.variable,
        'font-sans',
        inter.variable,
      )}
    >
      <body className="min-h-full flex flex-col">
        <Providers>
          {children}
          <Toaster richColors containerAriaLabel="Notificaciones" />
        </Providers>
        <PwaRegistration />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
