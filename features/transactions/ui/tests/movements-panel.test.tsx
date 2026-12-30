import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useIsMobile } from '@/hooks/use-mobile';
import { MovementsPanel } from '../movements-panel';
import { data, row } from '../../models/tests/fixtures';
const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/hooks/use-mobile', () => ({
  useIsMobile: vi.fn().mockReturnValue(false),
}));
vi.mock('../../server/actions', () => ({
  saveMovement: vi.fn(),
  lookupRate: vi.fn(),
}));
describe('MovementsPanel', () => {
  it('switches type tabs, keeps other filters and resets pagination', async () => {
    const user = userEvent.setup();
    const filters = { ...data.filters, search: 'Café', page: 2, offset: 25 };
    const view = render(<MovementsPanel data={{ ...data, filters }} />);
    expect(screen.getByRole('tab', { name: 'Todos' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.click(screen.getByRole('tab', { name: 'Ingresos' }));
    expect(push).toHaveBeenLastCalledWith(
      '/transactions?kind=income&search=Caf%C3%A9',
      { scroll: false },
    );
    await user.click(screen.getByRole('tab', { name: 'Gastos' }));
    expect(push).toHaveBeenLastCalledWith(
      '/transactions?kind=expense&search=Caf%C3%A9',
      { scroll: false },
    );
    view.rerender(
      <MovementsPanel
        data={{ ...data, filters: { ...filters, kind: 'expense' } }}
      />,
    );
    expect(screen.getByRole('tab', { name: 'Gastos' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tabpanel', { name: 'Gastos' })).toBeVisible();
    await user.click(screen.getByRole('tab', { name: 'Todos' }));
    expect(push).toHaveBeenLastCalledWith('/transactions?search=Caf%C3%A9', {
      scroll: false,
    });
    await user.click(screen.getByRole('button', { name: 'Filtros' }));
    const drawer = within(await screen.findByRole('dialog'));
    expect(drawer.queryByText('Tipos')).toBeNull();
    expect(drawer.getByRole('link', { name: 'Limpiar' })).toHaveAttribute(
      'href',
      '/transactions?kind=expense',
    );
    await user.clear(drawer.getByLabelText('Buscar'));
    fireEvent.change(drawer.getByLabelText('Fecha exacta'), {
      target: { value: '2024-12-01' },
    });
    await user.click(drawer.getByRole('button', { name: 'Aplicar filtros' }));
    expect(push).toHaveBeenLastCalledWith(
      '/transactions?day=2024-12-01&kind=expense',
      { scroll: false },
    );
  });

  it('opens filters from the bottom on mobile and restores applied values after dismissal', async () => {
    vi.mocked(useIsMobile).mockReturnValueOnce(true).mockReturnValue(true);
    try {
      const user = userEvent.setup();
      render(
        <MovementsPanel
          data={{ ...data, filters: { ...data.filters, search: 'Café' } }}
        />,
      );
      const trigger = screen.getByRole('button', { name: 'Filtros' });
      await user.click(trigger);
      const drawer = await screen.findByRole('dialog', {
        name: 'Filtros de movimientos',
      });
      expect(drawer).toHaveAttribute('data-swipe-direction', 'down');
      expect(
        drawer.querySelector('[data-slot="drawer-swipe-handle"]'),
      ).toBeVisible();
      expect(
        within(drawer).getByRole('link', { name: 'Limpiar' }),
      ).toHaveAttribute('href', '/transactions');
      await user.clear(within(drawer).getByLabelText('Buscar'));
      await user.type(within(drawer).getByLabelText('Buscar'), 'Borrador');
      await user.click(
        within(drawer).getByRole('button', { name: 'Cerrar filtros' }),
      );
      expect(screen.queryByRole('dialog')).toBeNull();
      await user.click(trigger);
      expect(await screen.findByLabelText('Buscar')).toHaveValue('Café');
    } finally {
      vi.mocked(useIsMobile).mockReturnValue(false);
    }
  });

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
      '/transactions?account=' + row.account,
    );
    expect(screen.getByText('Siguiente')).toHaveAttribute(
      'href',
      expect.stringContaining('page=3'),
    );
    expect(screen.queryByLabelText('Buscar')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Filtros' }));
    const drawer = await screen.findByRole('dialog', {
      name: 'Filtros de movimientos',
    });
    expect(drawer).toHaveAttribute('data-swipe-direction', 'right');
    expect(
      drawer.querySelector('[data-slot="drawer-swipe-handle"]'),
    ).toBeNull();
    await user.click(document.getElementById('filter-account')!);
    expect(
      await screen.findByRole('menuitem', { name: 'Banco' }),
    ).toBeVisible();
    await user.click(screen.getByRole('menuitem', { name: 'Banco' }));
    expect(document.getElementById('filter-account')).toHaveTextContent(
      'Banco',
    );
    await user.type(within(drawer).getByLabelText('Buscar'), 'Cena');
    const form = document.querySelector<HTMLFormElement>('#movement-filters')!;
    expect(form).toHaveAttribute('action', '/transactions');
    fireEvent.submit(form);
    expect(push).toHaveBeenCalledWith(
      '/transactions?search=Cena&account=' +
        data.accounts.find((account) => account.name === 'Banco')?.id,
      { scroll: false },
    );
    expect(
      screen.queryByRole('dialog', { name: 'Filtros de movimientos' }),
    ).toBeNull();
    for (const name of ['Nuevo movimiento', 'Editar Cena', 'Eliminar Cena']) {
      await user.click(screen.getByRole('button', { name }));
      expect(await screen.findByRole('dialog')).toBeVisible();
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    }
  });
});
