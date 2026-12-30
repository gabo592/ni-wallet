import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useCards } from '../../hooks/use-cards';
import { saveOperation } from '../../server/actions';
import type { Workspace } from '../../models/schemas';
import { CardForm } from '../card-form';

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

function Form({ kind }: { kind: 'purchase' | 'payment' }) {
  const controller = useCards(data, '36.5');
  return (
    <>
      <button onClick={() => controller.open(kind)}>Abrir</button>
      <CardForm data={data} controller={controller} />
    </>
  );
}

describe('CardForm', () => {
  it('shows field validation, handles cross-currency purchases and warns above the limit', async () => {
    vi.mocked(saveOperation).mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<Form kind="purchase" />);
    await user.click(screen.getByRole('button', { name: 'Abrir' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Registrar compra' }),
    );
    const original = dialog.getByLabelText(/Importe original/);
    await user.type(original, '1.234');
    await user.click(dialog.getByRole('button', { name: 'Guardar' }));
    expect(
      await dialog.findByText('Ingresa un importe con hasta dos decimales.'),
    ).toBeVisible();
    await user.click(
      dialog.getByRole('combobox', { name: /Moneda de la deuda/ }),
    );
    await user.click(await screen.findByRole('option', { name: 'Dólares' }));
    await user.clear(original);
    await user.type(original, '401.50');
    await user.type(dialog.getByLabelText(/Importe aplicado/), '11');
    expect(dialog.getByRole('status')).toHaveTextContent(
      'La compra supera el disponible estimado.',
    );
    expect(dialog.getByLabelText(/Fecha/)).toHaveAttribute('max', data.today);
    fireEvent.change(dialog.getByLabelText(/Fecha/), {
      target: { value: '2027-01-06' },
    });
    fireEvent.change(dialog.getByLabelText(/Descripción/), {
      target: { value: 'Supermercado' },
    });
    await user.click(dialog.getByRole('button', { name: 'Guardar' }));
    expect(saveOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'purchase',
        originalCurrency: 'NIO',
        postedCurrency: 'USD',
        original: '401.50',
        posted: '11',
        description: 'Supermercado',
        date: '2027-01-06',
      }),
    );
  });

  it('uses the account currency for the payment amount', async () => {
    const user = userEvent.setup();
    render(<Form kind="payment" />);
    await user.click(screen.getByRole('button', { name: 'Abrir' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Pagar tarjeta' }),
    );
    expect(
      dialog.getByRole('combobox', { name: /Cuenta de origen/ }),
    ).toHaveTextContent('Banco');
    expect(dialog.getByLabelText(/Importe original · NIO/)).toBeVisible();
    expect(dialog.queryByRole('combobox', { name: /Categoría/ })).toBeNull();
    expect(dialog.queryByLabelText(/Importe aplicado/)).toBeNull();
  });
});
