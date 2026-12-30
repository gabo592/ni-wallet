import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setCardDeleted } from '../../server/actions';
import { CardsPanel } from '../cards-panel';
import type { Workspace } from '../../models/schemas';
const { mobile } = vi.hoisted(() => ({
  mobile: vi.fn().mockReturnValue(false),
}));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: mobile }));
const { save } = vi.hoisted(() => ({
  save: vi.fn().mockResolvedValue({ ok: true }),
}));
vi.mock('../../server/actions', () => ({
  saveOperation: save,
  setCardDeleted: vi.fn().mockResolvedValue({ ok: true }),
}));
const card = {
  id: crypto.randomUUID(),
  name: 'Viajes',
  brand: 'visa',
  currency: 'USD',
  last_four: '0007',
  limit_cents: 300000,
  usd: '100',
  nio: '0',
} as const;
const data: Workspace = {
  today: '2025-01-01',
  cards: [
    card,
    {
      ...card,
      id: crypto.randomUUID(),
      brand: 'mastercard',
      name: 'Casa',
      last_four: null,
    },
  ],
  accounts: [
    {
      id: crypto.randomUUID(),
      name: 'Banco',
      currency: 'USD',
      archived: false,
    },
  ],
  categories: [{ id: crypto.randomUUID(), name: 'Transporte' }],
  operations: [],
};
describe('CardsPanel', () => {
  it('updates the dual-currency estimate and displays previous debt for a card with a generic brand', async () => {
    const user = userEvent.setup();
    mobile.mockReturnValue(false);
    render(
      <CardsPanel
        reference="0"
        data={{
          ...data,
          cards: [
            { ...card, brand: 'other', nio: '3650', previous_nio_cents: 125 },
          ],
        }}
      />,
    );
    expect(screen.getByText('Ingresa una tasa')).toBeVisible();
    await user.click(screen.getByText('Tipo de cambio del disponible'));
    expect(screen.getByText(/BCN · 2025-01-01/)).toBeVisible();
    const rate = screen.getByLabelText(/Tipo de cambio para el disponible/);
    await user.clear(rate);
    await user.type(rate, '36.5');
    expect(screen.queryByText('Ingresa una tasa')).toBeNull();
    await user.click(
      screen.getByRole('button', { name: 'Ver detalles de Viajes' }),
    );
    expect(
      within(await screen.findByRole('dialog')).getByText('C$ 1.25'),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(
      screen.getByRole('button', { name: 'Ver detalles de Viajes' }),
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('confirms deletion and restores from the deleted list', async () => {
    const u = userEvent.setup();
    mobile.mockReturnValueOnce(true).mockReturnValue(true);
    const view = render(<CardsPanel data={data} reference={null} />);
    await u.click(
      screen.getByRole('button', { name: 'Ver detalles de Viajes' }),
    );
    expect(
      document.querySelector('[data-slot="drawer-swipe-handle"]'),
    ).toBeVisible();
    await u.click(screen.getByRole('button', { name: /^Eliminar tarjeta$/ }));
    await u.click(screen.getByRole('button', { name: 'Cancelar eliminación' }));
    expect(setCardDeleted).not.toHaveBeenCalled();
    await u.click(screen.getByRole('button', { name: /^Eliminar tarjeta$/ }));
    await u.click(
      screen.getByRole('button', { name: 'Confirmar eliminación' }),
    );
    expect(setCardDeleted).toHaveBeenCalledWith(card.id, true);
    view.rerender(
      <CardsPanel
        data={{ ...data, cards: [{ ...card, deleted_at: '2025-01-01' }] }}
        reference={null}
      />,
    );
    await u.click(
      await screen.findByRole('button', { name: 'Ver Viajes eliminada' }),
    );
    expect(
      screen.queryByRole('button', { name: 'Registrar compra' }),
    ).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Restaurar tarjeta' }));
    expect(setCardDeleted).toHaveBeenCalledWith(card.id, false);
    mobile.mockReturnValue(false);
  });
  it('prefills the selected card and preserves a zero reported balance', async () => {
    const u = userEvent.setup();
    render(
      <CardsPanel
        data={{
          ...data,
          cards: [
            {
              ...card,
              next_cutoff: '2027-01-15',
              next_payment: '2027-02-05',
              reported_nio_cents: 0,
              reported_usd_cents: 15000,
              previous_usd_cents: 5000,
            },
          ],
        }}
        reference={null}
      />,
    );
    expect(screen.getByRole('img', { name: 'Logo de Visa' })).toHaveAttribute(
      'src',
      '/card-brands/visa.svg',
    );
    await u.click(
      screen.getByRole('button', { name: 'Ver detalles de Viajes' }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'Viajes' }),
    ).toHaveAttribute('data-slot', 'dialog-content');
    expect(
      document.querySelector('[data-slot="drawer-swipe-handle"]'),
    ).toBeNull();
    await u.click(await screen.findByRole('button', { name: 'Editar Viajes' }));
    expect(
      await screen.findByRole('dialog', { name: 'Editar tarjeta' }),
    ).toBeVisible();
    expect(screen.getByLabelText(/Nombre o apodo/)).toHaveValue('Viajes');
    expect(screen.getByLabelText(/Fecha de referencia del corte/)).toHaveValue(
      '2027-01-15',
    );
    expect(screen.getByLabelText(/Fecha de referencia del pago/)).toHaveValue(
      '2027-02-05',
    );
    expect(screen.getByLabelText('Saldo actual total en córdobas')).toHaveValue(
      '0.00',
    );
    expect(screen.getByLabelText('Saldo actual total en dólares')).toHaveValue(
      '150.00',
    );
    expect(
      screen.getByLabelText('Deuda del corte anterior en dólares'),
    ).toHaveValue('50.00');
    await u.clear(screen.getByLabelText(/Últimos 4/));
    await u.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'edit',
        id: card.id,
        lastFour: '',
        reportedNio: '0.00',
        reportedUsd: '150.00',
      }),
    );
  });
  it('links to the card history outside of its details', async () => {
    const u = userEvent.setup();
    render(<CardsPanel data={data} reference={null} />);
    expect(
      screen.getByRole('link', { name: 'Ver historial de Viajes' }),
    ).toHaveAttribute('href', '/cards/' + card.id);
    expect(
      screen.queryByRole('button', { name: /Registrar compra|Transferir/ }),
    ).toBeNull();
    await u.click(
      screen.getByRole('button', { name: 'Ver detalles de Viajes' }),
    );
    const details = await screen.findByRole('dialog');
    expect(within(details).queryByText('Historial de compras')).toBeNull();
    expect(
      within(details).queryByRole('button', { name: 'Pagar tarjeta' }),
    ).toBeNull();
  });
  it('creates a card with an alias and brand and no suffix', async () => {
    const u = userEvent.setup();
    render(<CardsPanel data={{ ...data, cards: [] }} reference={null} />);
    await u.click(screen.getByRole('button', { name: 'Nueva tarjeta' }));
    const dialog = await screen.findByRole('dialog');
    await u.click(within(dialog).getByText('Guardar'));
    expect(await screen.findByText('Selecciona la marca.')).toBeVisible();
    await u.type(screen.getByLabelText(/Nombre o apodo/), 'Mi tarjeta');
    await u.click(document.getElementById('card-field-brand')!);
    await u.click(await screen.findByRole('option', { name: 'Visa' }));
    await u.type(screen.getByLabelText(/Límite compartido/), '3000');
    expect(screen.getByLabelText(/Últimos 4/)).toHaveAttribute(
      'maxlength',
      '4',
    );
    await u.click(within(dialog).getByText('Guardar'));
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Mi tarjeta',
        brand: 'visa',
        lastFour: '',
      }),
    );
  });
});
