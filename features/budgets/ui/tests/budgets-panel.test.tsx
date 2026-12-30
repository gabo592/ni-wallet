import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BudgetsPanel } from '../budgets-panel';
import { deleteBudget, saveBudget } from '../../server/actions';
import { category, data, monthlyBudget } from '../../models/tests/fixtures';

vi.mock('../../server/actions', () => ({
  saveBudget: vi.fn(),
  deleteBudget: vi.fn(),
}));

describe('BudgetsPanel', () => {
  it('requires confirmation before deleting the selected budget', async () => {
    const user = userEvent.setup();
    const wait = Promise.withResolvers<{ ok: true }>();
    vi.mocked(deleteBudget).mockReturnValueOnce(wait.promise);
    render(<BudgetsPanel data={data} />);
    const trigger = screen.getByRole('button', {
      name: 'Eliminar presupuesto de Alimentación en NIO',
    });
    await user.click(trigger);
    let dialog = within(
      await screen.findByRole('dialog', { name: 'Eliminar presupuesto' }),
    );
    expect(
      dialog.getByText(/Los gastos registrados se conservarán/),
    ).toBeVisible();
    await user.click(dialog.getByRole('button', { name: 'Cancelar' }));
    expect(deleteBudget).not.toHaveBeenCalled();
    await user.click(trigger);
    dialog = within(
      await screen.findByRole('dialog', { name: 'Eliminar presupuesto' }),
    );
    await user.click(
      dialog.getByRole('button', { name: 'Eliminar presupuesto' }),
    );
    expect(
      await dialog.findByRole('button', { name: 'Eliminando…' }),
    ).toBeDisabled();
    expect(deleteBudget).toHaveBeenCalledExactlyOnceWith({
      month: data.month,
      categoryId: category.id,
      currency: 'NIO',
    });
    await act(async () => wait.resolve({ ok: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows posted spend and remaining limits or overages separately by currency', () => {
    render(
      <BudgetsPanel
        data={{
          ...data,
          budgets: [
            monthlyBudget,
            {
              ...monthlyBudget,
              currency: 'USD',
              limitCents: '1000',
              spentCents: '1500',
            },
          ],
        }}
      />,
    );
    expect(screen.getByLabelText('Mes')).toHaveValue('2025-01');
    const [nio, usd] = screen
      .getAllByRole('listitem')
      .map((item) => within(item));
    expect(nio.getByText('C$ 500.00')).toBeVisible();
    expect(nio.getByText('C$ 375.00')).toBeVisible();
    expect(nio.getByText('C$ 125.00')).toBeVisible();
    expect(nio.getByRole('progressbar')).toHaveAttribute('value', '75');
    expect(usd.getByText('Excedido por')).toBeVisible();
    expect(usd.getByText('US$ 5.00')).toBeVisible();
    expect(
      nio.getByRole('link', { name: 'Ver gastos de la categoría' }),
    ).toHaveAttribute(
      'href',
      '/transactions?month=2025-01&kind=expense&category=' + category.id,
    );
  });

  it('offers setup for no expense categories and hides the ledger link for a future month', () => {
    const view = render(
      <BudgetsPanel data={{ ...data, budgets: [], categories: [] }} />,
    );
    expect(
      screen.getByRole('link', { name: 'Ver categorías' }),
    ).toHaveAttribute('href', '/categories');
    expect(screen.getByText(/Activa una categoría de gasto/)).toBeVisible();
    view.rerender(<BudgetsPanel data={{ ...data, month: '2025-02' }} />);
    expect(
      screen.queryByRole('link', { name: 'Ver gastos de la categoría' }),
    ).toBeNull();
  });

  it('creates a limit in the selected category and currency', async () => {
    vi.mocked(saveBudget).mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<BudgetsPanel data={{ ...data, budgets: [] }} />);
    expect(screen.getByText(/Agrega un presupuesto/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Nuevo presupuesto' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Nuevo presupuesto' }),
    );
    await user.click(
      dialog.getByRole('button', { name: 'Guardar presupuesto' }),
    );
    expect(await dialog.findByText('Selecciona una categoría.')).toBeVisible();
    expect(dialog.getByText(/Ingresa un límite/)).toBeVisible();
    await user.click(dialog.getByRole('combobox', { name: /Categoría/ }));
    await user.click(
      await screen.findByRole('option', { name: 'Alimentación' }),
    );
    await user.click(dialog.getByRole('combobox', { name: /Moneda/ }));
    await user.click(
      await screen.findByRole('option', { name: 'Dólares (US$)' }),
    );
    await user.type(dialog.getByLabelText(/Límite mensual/), '100,25');
    await user.click(
      dialog.getByRole('button', { name: 'Guardar presupuesto' }),
    );
    expect(saveBudget).toHaveBeenCalledWith({
      mode: 'create',
      month: data.month,
      categoryId: category.id,
      currency: 'USD',
      limit: '100,25',
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('exposes the pending state while editing only the monthly limit', async () => {
    const deferred = Promise.withResolvers<{ ok: true }>();
    vi.mocked(saveBudget).mockReturnValue(deferred.promise);
    const user = userEvent.setup();
    render(<BudgetsPanel data={data} />);
    await user.click(
      screen.getByRole('button', {
        name: 'Editar presupuesto de Alimentación en NIO',
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Editar presupuesto' }),
    );
    expect(dialog.queryByRole('combobox')).toBeNull();
    expect(dialog.getByLabelText(/Límite mensual/)).toHaveValue('500.00');
    await user.click(
      dialog.getByRole('button', { name: 'Guardar presupuesto' }),
    );
    expect(
      await dialog.findByRole('button', { name: 'Guardando…' }),
    ).toBeDisabled();
    expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    await act(async () => deferred.resolve({ ok: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('discards a draft when dismissed', async () => {
    const user = userEvent.setup();
    render(<BudgetsPanel data={data} />);
    await user.click(screen.getByRole('button', { name: 'Nuevo presupuesto' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Nuevo presupuesto' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
