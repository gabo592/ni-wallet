// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { updateSession } from '@/lib/supabase/proxy';
import { proxy, config } from '../proxy';

vi.mock('@/lib/supabase/proxy', () => ({ updateSession: vi.fn() }));

describe('proxy', () => {
  it('returns the session response without losing cookies or headers', async () => {
    const request = new NextRequest('https://wallet.example/');
    const response = NextResponse.next();
    vi.mocked(updateSession).mockResolvedValue(response);
    expect(await proxy(request)).toBe(response);
    expect(updateSession).toHaveBeenCalledWith(request);
  });

  it.each([
    '/',
    '/accounts',
    '/transactions',
    '/auth',
    '/auth/login',
    '/auth/callback',
    '/authentication',
    '/login',
    '/reports/export.csv',
  ])('refreshes sessions for app and auth paths: %s', (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
  });

  it.each([
    '/_vercel/insights/script.js',
    '/_vercel/speed-insights/script.js',
    '/_vercel/insights/view',
    '/_vercel/speed-insights/vitals',
    '/_next/static/chunks/app.js',
    '/_next/image?url=%2Fimages%2Flogo.png&w=64&q=75',
    '/images/logo.png',
    '/docs/manifest.json',
    '/favicon.ico',
    '/manifest.webmanifest',
    '/robots.txt',
    '/sitemap.xml',
    '/sw.js',
    '/offline.html',
  ])('bypasses session handling for infrastructure: %s', (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
  });
});
