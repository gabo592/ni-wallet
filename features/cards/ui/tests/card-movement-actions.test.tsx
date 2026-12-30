import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Workspace } from '../../models/schemas';
import { CardMovementActions } from '../card-movement-actions';

vi.mock('../../server/actions', () => ({
  saveOperation: vi.fn(),
  setCardDeleted: vi.fn(),
}));

const id = '4a08ab26-7083-4595-80ae-4aa2a57ce8bf';
const data: Workspace = {
  today: '2027-01-07',
  operations: [],
  accounts: [{ id, currency: 'NIO', archived: false, name: 'Banco' }],
  categories: [{ id, name: 'Alimentos' }],
  cards: [
    {
      id,
      name: 'Viajes',
      brand: 'visa',
      last_four: null,
      currency: 'USD',
      limit_cents: 1000,
      nio: '0',
      usd: '0',
    },
  ],
};

describe('CardMovementActions', () => {
  it('opens the purchase and payment forms from Movimientos', async () => {
    const user = userEvent.setup();
    render(<CardMovementActions data={data} reference={null} />);
    const more = screen.getByRole('button', {
      name: 'Más acciones de movimientos',
    });
    expect(screen.queryByText('Registrar compra con tarjeta')).toBeNull();
    await user.click(more);
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Registrar compra con tarjeta',
      }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'Registrar compra' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.click(more);
    await user.click(
      await screen.findByRole('menuitem', { name: 'Pagar tarjeta' }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'Pagar tarjeta' }),
    ).toBeVisible();
  });

  it('requires an active card and disables operations without their prerequisites', async () => {
    const user = userEvent.setup();
    const view = render(
      <CardMovementActions
        data={{ ...data, categories: [], accounts: [] }}
        reference={null}
      />,
    );
    await user.click(
      screen.getByRole('button', { name: 'Más acciones de movimientos' }),
    );
    expect(
      await screen.findByRole('menuitem', {
        name: 'Registrar compra con tarjeta',
      }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByRole('menuitem', { name: 'Pagar tarjeta' }),
    ).toHaveAttribute('aria-disabled', 'true');
    view.rerender(
      <CardMovementActions
        data={{
          ...data,
          cards: [{ ...data.cards[0], deleted_at: '2027-01-07' }],
        }}
        reference={null}
      />,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});
