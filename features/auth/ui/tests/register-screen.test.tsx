import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RegisterScreen } from '../register-screen';
vi.mock('../register-form', () => ({
  RegisterForm: () => <form aria-label="Acceso" />,
}));
describe('register screen', () => {
  it('renders brand, main heading, theme control and feature form', () => {
    render(<RegisterScreen />);
    expect(screen.getByRole('heading', { level: 1 })).toBeVisible();
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('form'));
    expect(screen.getByText('Ni Wallet')).toBeVisible();
    expect(
      document.querySelector('[data-test-id="theme-toggle"]'),
    ).toBeInTheDocument();
  });
});
