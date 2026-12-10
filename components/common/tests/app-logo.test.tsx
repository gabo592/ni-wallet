import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppLogo } from '../app-logo';
describe('AppLogo', () => {
  it('renders the application logo at the requested dimensions', () => {
    render(<AppLogo width={40} height={40} />);
    expect(screen.getByRole('img')).toHaveAttribute('alt', 'Logo');
    expect(screen.getByRole('img')).toHaveAttribute('width', '40');
    expect(screen.getByRole('img')).toHaveAttribute('height', '40');
  });
});
