import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Page, { metadata } from '../page';
vi.mock('@/features/auth/ui/login-screen', () => ({
  LoginScreen: () => <div data-testid="screen" />,
}));
describe('login page', () => {
  it('composes its feature screen', () => {
    expect(metadata.title).toBe('Iniciar sesión');
    render(<Page />);
    expect(screen.getByTestId('screen')).toBeInTheDocument();
  });
});
