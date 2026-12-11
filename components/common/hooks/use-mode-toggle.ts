'use client';

import { useTheme } from 'next-themes';

export function useModeToggle() {
  const { setTheme } = useTheme();

  return {
    selectLight: () => setTheme('light'),
    selectDark: () => setTheme('dark'),
    selectSystem: () => setTheme('system'),
  };
}
