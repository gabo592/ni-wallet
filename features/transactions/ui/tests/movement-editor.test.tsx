import { describe, it, expect, vi } from 'vitest';
import {
  render,
  screen,
  act,
  waitFor,
  fireEvent,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MovementEditor } from '../movement-editor';
import { useMovements } from '../../hooks/use-movements';
import { data, row } from '../../models/tests/fixtures';
const { save, lookup } = vi.hoisted(() => ({ save: vi.fn(), lookup: vi.fn() }));
vi.mock('../../server/actions', () => ({
  saveMovement: save,
  lookupRate: lookup,
}));
function Harness() {
  const c = useMovements(data);
  return (
    <>
      <button onClick={() => c.open()}>Create</button>
      <button onClick={() => c.open(row)}>Edit</button>
      <MovementEditor c={c} today={data.today} />
    </>
  );
}
describe('MovementEditor', () => {
  it('validates blank fields, selects options and accepts a manual debit', async () => {
    const user = userEvent.setup();
    const wait = Promise.withResolvers<string>();
    lookup.mockReturnValueOnce(wait.promise).mockResolvedValueOnce(null);
    render(<Harness />);
    await user.click(screen.getByText('Create'));
    await user.click(screen.getByText('Guardar'));
    expect(await screen.findByText('Selecciona una opción.')).toBeVisible();
    await user.click(screen.getByText('Ingreso'));
    await user.click(document.getElementById('movement-category')!);
    await user.click(await screen.findByRole('menuitem', { name: 'Ventas' }));
    await user.click(screen.getByText('US$'));
    expect(screen.getByText('Consultando al BCN…')).toBeVisible();
    await act(async () => wait.resolve('36.6243'));
    await user.click(screen.getByText('Usar tasa oficial'));
    await user.type(document.getElementById('movement-original')!, '10');
    await user.click(screen.getByText('C$'));
    await user.click(screen.getByText('US$'));
    expect(await screen.findByText(/Sin referencia/)).toBeVisible();
    await user.type(document.getElementById('movement-rate')!, '36,5');
    expect(document.getElementById('movement-applied')).toHaveValue('365.00');
    await user.clear(document.getElementById('movement-applied')!);
    await user.type(document.getElementById('movement-applied')!, '365');
    expect(document.getElementById('movement-rate')).toHaveValue('36.5');
  });
  it('confirms a changed debit and disables repeated saves', async () => {
    const user = userEvent.setup();
    const wait = Promise.withResolvers<{ ok: true }>();
    save.mockReturnValueOnce(wait.promise);
    render(<Harness />);
    await user.click(screen.getByText('Edit'));
    fireEvent.change(document.getElementById('movement-date')!, {
      target: { value: '2025-01-14' },
    });
    await user.clear(document.getElementById('movement-original')!);
    await user.type(document.getElementById('movement-original')!, '20');
    await user.click(screen.getByText('Guardar'));
    await user.click(await screen.findByText('Confirmar cambios'));
    expect(await screen.findByText('Guardando…')).toBeDisabled();
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ date: '2025-01-14' }),
    );
    await act(async () => wait.resolve({ ok: true }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
