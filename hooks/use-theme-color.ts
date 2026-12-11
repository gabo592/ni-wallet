'use client';

import { useEffect } from 'react';
import { useTheme } from 'next-themes';
import { site } from '@/lib/site';

export function useThemeColor() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (!resolvedTheme) return;
    const color =
      resolvedTheme === 'dark' ? site.darkThemeColor : site.themeColor;
    // Both variants follow manual preferences as well as the OS theme.
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach((meta) => {
        meta.content = color;
      });
  }, [resolvedTheme]);
}
