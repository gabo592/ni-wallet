import { render, screen } from '@testing-library/react';
import { it, describe, expect, vi } from 'vitest';
import AccountsPage, { metadata } from '../page';
vi.mock('@/features/accounts/ui/accounts-screen', () => ({
  AccountsScreen: () => <h1>Cuentas</h1>,
}));
describe('AccountsPage', () => {
  it('renders the accounts screen', () => {
    render(<AccountsPage />);
    expect(screen.getByRole('heading')).toHaveTextContent(
      String(metadata.title),
    );
  });
});
