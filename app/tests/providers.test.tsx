import { render, screen } from '@testing-library/react';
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
    render(
      <Providers>
        <Consumer />
      </Providers>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('system');
  });
});
