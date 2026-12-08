import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Providers } from '@/app/providers';
import Home from '../page';

describe('Public home page', () => {
  it('renders the theme selector on the public home page', () => {
    render(
      <Providers>
        <Home />
      </Providers>,
    );
    expect(screen.getByRole('button', { name: 'Toggle theme' })).toBeVisible();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
