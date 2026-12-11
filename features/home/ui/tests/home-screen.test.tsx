import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomeScreen } from '../home-screen';
describe('HomeScreen', () => {
  it('renders the welcome content without financial fixtures', () => {
    render(<HomeScreen />);
    expect(
      screen.getByRole('heading', { name: 'Te damos la bienvenida' }),
    ).toBeVisible();
    expect(
      document.querySelector('[data-test-id="home-welcome"]'),
    ).toBeVisible();
  });
});
