import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Page from '../page';
vi.mock('@/features/auth/ui/login-screen', () => ({
  LoginScreen: () => <div data-testid="screen" />,
}));
describe('login page', () => {
  it('composes its feature screen', () => {
    render(<Page />);
    expect(screen.getByTestId('screen')).toBeInTheDocument();
  });
});
