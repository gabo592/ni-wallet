import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CategoriesPanel } from '../categories-panel';
const save = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
vi.mock('../../server/actions', () => ({ saveCategory: save }));
const category = {
  id: '30000000-0000-4000-8000-000000000003',
  name: 'Caja',
  kind: 'expense',
  icon: 'tag',
  color: 'green',

  archived: false,
} as const;
const button = (name: string) => screen.getByRole('button', { name });
describe('CategoriesPanel', () => {
  it('dismisses an unsaved category with Escape', async () => {
    const user = userEvent.setup();
    render(<CategoriesPanel categories={[]} />);
    await user.click(button('Nueva categoría'));
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(save).not.toHaveBeenCalled();
  });
  it('restores archived categories', async () => {
    const user = userEvent.setup();
    render(
      <CategoriesPanel
        categories={[
          category,
          {
            ...category,
            id: '2',
            archived: true,

            name: 'Banco',
          },
        ]}
      />,
    );
    await user.click(button('Restaurar Banco'));
    await user.click(button('Restaurar'));
    expect(save).toHaveBeenCalledWith({
      action: 'archive',
      id: '2',
      archived: false,
    });
  });
  it('validates and saves a customized category', async () => {
    const user = userEvent.setup();
    render(<CategoriesPanel categories={[]} />);
    expect(
      screen.getByText('No hay categorías activas de gastos.'),
    ).toBeVisible();
    await user.click(button('Nueva categoría'));
    expect(button('Gasto')).toHaveAttribute('aria-pressed', 'true');
    await user.click(button('Crear categoría'));
    expect(
      await screen.findByText('Ingresa el nombre de la categoría.'),
    ).toBeVisible();
    await user.type(screen.getByLabelText(/Nombre/), 'Ahorro');
    await user.click(button('Ingreso'));
    await user.click(button('Regalo'));
    await user.click(button('Azul'));
    await user.click(button('Crear categoría'));
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Ahorro',
          action: 'create',

          icon: 'gift',
          kind: 'income',
          color: 'blue',
        }),
      ),
    );
  });
  it('omits immutable fields on edit and allows cancellation', async () => {
    const user = userEvent.setup();
    render(<CategoriesPanel categories={[category]} />);
    await user.click(button('Editar Caja'));
    expect(screen.queryByRole('button', { name: 'Gasto' })).toBeNull();
    await user.click(button('Cancelar'));
    expect(save).not.toHaveBeenCalled();
    await user.click(button('Archivar Caja'));
    await user.click(button('Archivar'));
    expect(save).toHaveBeenCalledWith({
      action: 'archive',
      id: category.id,
      archived: true,
    });
  });
});
