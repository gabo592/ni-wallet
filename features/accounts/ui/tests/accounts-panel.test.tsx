import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccountsPanel } from '../accounts-panel';
const save = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
vi.mock('../../server/actions', () => ({ saveAccount: save }));
const account = {
  id: '30000000-0000-4000-8000-000000000003',
  name: 'Caja',
  kind: 'cash',
  icon: 'wallet',
  color: 'green',
  currency: 'NIO',
  balance_cents: '10',
  archived: false,
} as const;
const button = (name: string) => screen.getByRole('button', { name });
describe('AccountsPanel', () => {
  it('dismisses an unsaved account with Escape', async () => {
    const user = userEvent.setup();
    render(<AccountsPanel accounts={[]} defaultCurrency="NIO" />);
    await user.click(button('Nueva cuenta'));
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(save).not.toHaveBeenCalled();
  });
  it('hides and reveals balances including archived accounts', async () => {
    const user = userEvent.setup();
    render(
      <AccountsPanel
        accounts={[
          account,
          {
            ...account,
            id: '2',
            archived: true,
            currency: 'USD',
            name: 'Banco',
          },
        ]}
        defaultCurrency="NIO"
      />,
    );
    expect(screen.getAllByText('C$ 0.10')).toHaveLength(2);
    expect(screen.getByText('US$ 0.00')).toBeVisible();
    await user.click(button('Ocultar saldos'));
    expect(screen.getAllByText('••••••')).toHaveLength(4);
    await user.click(button('Mostrar saldos'));
    expect(screen.getByText('US$ 0.10')).toBeVisible();
    await user.click(button('Restaurar Banco'));
    await user.click(button('Restaurar'));
    expect(save).toHaveBeenCalledWith({
      action: 'archive',
      id: '2',
      archived: false,
    });
  });
  it('validates and saves a customized account with the preferred currency', async () => {
    const user = userEvent.setup();
    render(<AccountsPanel accounts={[]} defaultCurrency="USD" />);
    expect(screen.getByText('No tienes cuentas activas')).toBeVisible();
    await user.click(button('Nueva cuenta'));
    expect(button('Dólares (US$)')).toHaveAttribute('aria-pressed', 'true');
    await user.click(button('Crear cuenta'));
    expect(
      await screen.findByText('Ingresa el nombre de la cuenta.'),
    ).toBeVisible();
    await user.type(screen.getByLabelText(/Nombre/), 'Ahorro');
    await user.click(button('Ahorros'));
    await user.click(button('Alcancía'));
    await user.click(button('Azul'));
    await user.click(button('Crear cuenta'));
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Ahorro',
          action: 'create',
          currency: 'USD',
          icon: 'piggy',
          kind: 'savings',
          color: 'blue',
        }),
      ),
    );
  });
  it('omits immutable fields on edit and allows cancellation', async () => {
    const user = userEvent.setup();
    render(<AccountsPanel accounts={[account]} defaultCurrency="NIO" />);
    await user.click(button('Editar Caja'));
    expect(screen.queryByLabelText(/Saldo inicial/)).toBeNull();
    await user.click(button('Cancelar'));
    expect(save).not.toHaveBeenCalled();
    await user.click(button('Archivar Caja'));
    await user.click(button('Archivar'));
    expect(save).toHaveBeenCalledWith({
      action: 'archive',
      id: account.id,
      archived: true,
    });
  });
});
