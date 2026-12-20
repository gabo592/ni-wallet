import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AccountsScreen } from '../accounts-screen';
vi.mock('../../server/queries', () => ({
  getAccounts: async () => ({ accounts: [], defaultCurrency: 'USD' }),
}));
vi.mock('../accounts-panel', () => ({
  AccountsPanel: ({ defaultCurrency }: { defaultCurrency: string }) => (
    <div>{defaultCurrency}</div>
  ),
}));
describe('AccountsScreen', () => {
  it('streams the authenticated panel after the loading state', async () => {
    const boundary = AccountsScreen().props.children;
    render(boundary.props.fallback);
    expect(screen.getByRole('status')).toHaveAccessibleName('Cargando cuentas');
    render(await boundary.props.children.type());
    expect(screen.getByText('USD')).toBeVisible();
  });
});
