import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useTheme } from 'next-themes';
import { Providers } from '../providers';

function Consumer() {
  const { theme } = useTheme();
  return <output>{theme}</output>;
}

describe('Providers', () => {
  it('provides the system theme preference to children by default', () => {
    localStorage.clear();
    const ui = (
      <Providers>
        <Consumer />
      </Providers>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(ui);
    document.body.append(container);
    render(ui, { container, hydrate: true });
    expect(screen.getByRole('status')).toHaveTextContent('system');
  });
});
