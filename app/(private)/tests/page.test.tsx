import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Providers } from '@/app/providers';
import Home from '../page';

describe('Private app home page', () => {
  it('renders the theme selector on the app entry page', () => {
    render(
      <Providers>
        <Home />
      </Providers>,
    );
    expect(
      document.querySelector('[data-test-id="theme-toggle"]')!,
    ).toBeVisible();
    expect(
      document.querySelector('[data-test-id="app-main"]')!,
    ).toBeInTheDocument();
  });
});
