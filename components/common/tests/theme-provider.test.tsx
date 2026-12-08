import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useTheme } from 'next-themes';
import { ThemeProvider } from '../theme-provider';

function Consumer() {
  const { theme } = useTheme();
  return <output>{theme}</output>;
}

describe('ThemeProvider', () => {
  it('provides the configured theme and renders children', () => {
    localStorage.clear();
    render(
      <ThemeProvider attribute="class" defaultTheme="dark">
        <Consumer />
      </ThemeProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveClass('dark');
  });
});
