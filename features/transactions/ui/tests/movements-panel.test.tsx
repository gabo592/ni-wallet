import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MovementsPanel } from '../movements-panel';
import { data, row } from '../../models/tests/fixtures';
vi.mock('../../server/actions', () => ({
  saveMovement: vi.fn(),
  lookupRate: vi.fn(),
}));
describe('MovementsPanel', () => {
  it('links card charges to their own workspace', () => {
    render(
      <MovementsPanel
        data={{
          ...data,
          rows: [{ ...row, card: { name: 'Viajes', currency: 'USD' } }],
        }}
      />,
    );
    expect(screen.getByRole('link', { name: 'Ver tarjeta' })).toHaveAttribute(
      'href',
      '/cards',
    );
  });
  it('labels a single result', () => {
    render(<MovementsPanel data={data} />);
    expect(screen.getByText(/1 movimiento ·/)).toBeVisible();
  });
  it('links to account setup when no accounts exist', () => {
    render(
      <MovementsPanel data={{ ...data, accounts: [], rows: [], count: 0 }} />,
    );
    expect(
      screen.getByRole('link', { name: 'Agregar cuenta' }),
    ).toHaveAttribute('href', '/accounts');
  });
  it('shows both signs, filter links, pagination and editor actions', async () => {
    const user = userEvent.setup();
    render(
      <MovementsPanel
        data={{
          ...data,
          filters: {
            ...data.filters,
            page: 2,
            offset: 25,
            account: row.account,
          },
          count: 55,
          rows: [
            row,
            {
              ...row,
              id: crypto.randomUUID(),
              description: '',
              kind: 'income',
              rate: '36',
              currency: 'USD',
            },
          ],
        }}
      />,
    );
    expect(screen.getByText('+ C$ 10.00')).toBeVisible();
    expect(screen.getByText('Anterior')).toHaveAttribute(
      'href',
      expect.stringContaining('page=1'),
    );
    expect(screen.getByText('Siguiente')).toHaveAttribute(
      'href',
      expect.stringContaining('page=3'),
    );
    await user.click(document.getElementById('filter-account')!);
    expect(
      await screen.findByRole('menuitem', { name: 'Banco' }),
    ).toBeVisible();
    await user.click(screen.getByRole('menuitem', { name: 'Banco' }));
    expect(document.getElementById('filter-account')).toHaveTextContent(
      'Banco',
    );
    await user.type(document.getElementById('filter-search')!, 'Cena');
    for (const name of ['Nuevo movimiento', 'Editar Cena', 'Eliminar Cena']) {
      await user.click(screen.getByRole('button', { name }));
      expect(await screen.findByRole('dialog')).toBeVisible();
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    }
  });
});
