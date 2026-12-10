import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LoginScreen } from '../login-screen';
vi.mock('../login-form', () => ({
  LoginForm: () => <form aria-label="Acceso" />,
}));
describe('login screen', () => {
  it('renders brand, main heading, theme control and feature form', () => {
    render(<LoginScreen />);
    expect(screen.getByRole('heading', { level: 1 })).toBeVisible();
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('form'));
    expect(screen.getByText('Ni Wallet')).toBeVisible();
    expect(
      document.querySelector('[data-test-id="theme-toggle"]'),
    ).toBeInTheDocument();
  });
});
