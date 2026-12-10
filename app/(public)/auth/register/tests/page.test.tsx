import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Page from '../page';
vi.mock('@/features/auth/ui/register-screen', () => ({
  RegisterScreen: () => <div data-testid="screen" />,
}));
describe('register page', () => {
  it('composes its feature screen', () => {
    render(<Page />);
    expect(screen.getByTestId('screen')).toBeInTheDocument();
  });
});
