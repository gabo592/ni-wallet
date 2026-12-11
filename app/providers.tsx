'use client';

import type { ReactNode } from 'react';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ThemeProvider } from '@/components/common/theme-provider';

function ThemeColor() {
  useThemeColor();
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <ThemeColor />
      {children}
    </ThemeProvider>
  );
}
