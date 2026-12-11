import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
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
    const ui = (
      <ThemeProvider attribute="class" defaultTheme="dark">
        <Consumer />
      </ThemeProvider>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(ui);
    document.body.append(container);
    render(ui, { container, hydrate: true });
    expect(screen.getByRole('status')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveClass('dark');
  });
});
