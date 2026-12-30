import { act, renderHook } from '@testing-library/react';
import { toast } from 'sonner';
import { describe, expect, it, vi } from 'vitest';
import { useBudgets } from '../use-budgets';
import { deleteBudget, saveBudget } from '../../server/actions';
import type { BudgetResult } from '../../models/schemas';
import {
  category,
  command,
  data,
  monthlyBudget,
} from '../../models/tests/fixtures';

vi.mock('../../server/actions', () => ({
  saveBudget: vi.fn(),
  deleteBudget: vi.fn(),
}));

describe('useBudgets', () => {
  it('confirms deletion once and keeps the dialog open on errors', async () => {
    const { result } = renderHook(() => useBudgets(data));
    await act(() => result.current.confirmRemoval());
    expect(deleteBudget).not.toHaveBeenCalled();
    act(() => result.current.setRemoval(monthlyBudget));
    const wait = Promise.withResolvers<BudgetResult>();
    vi.mocked(deleteBudget)
      .mockReturnValueOnce(wait.promise)
      .mockRejectedValueOnce(Error())
      .mockResolvedValueOnce({ ok: true });
    const error = vi.spyOn(toast, 'error');
    const success = vi.spyOn(toast, 'success');
    let request: Promise<void>;
    await act(async () => {
      request = result.current.confirmRemoval();
      await result.current.confirmRemoval();
    });
    expect(result.current.removing).toBe(true);
    expect(deleteBudget).toHaveBeenCalledExactlyOnceWith({
      month: data.month,
      categoryId: category.id,
      currency: 'NIO',
    });
    act(() => result.current.closeRemoval());
    expect(result.current.removal).toEqual(monthlyBudget);
    await act(async () => {
      wait.resolve({
        ok: false,
        message: 'No se pudo eliminar el presupuesto.',
      });
      await request;
    });
    expect(error).toHaveBeenLastCalledWith(
      'No se pudo eliminar el presupuesto.',
      expect.anything(),
    );
    await act(() => result.current.confirmRemoval());
    expect(error).toHaveBeenLastCalledWith(
      'No se pudo conectar. Inténtalo de nuevo.',
      expect.anything(),
    );
    await act(() => result.current.confirmRemoval());
    expect(success).toHaveBeenCalledWith(
      'Presupuesto eliminado.',
      expect.anything(),
    );
    expect(result.current.removal).toBeNull();
  });

  it('initializes the draft and guards simultaneous submissions and dismissal', async () => {
    const { result } = renderHook(() => useBudgets(data));
    act(() => result.current.open());
    expect(result.current.form.getValues()).toMatchObject({
      mode: 'create',
      currency: data.defaultCurrency,
      month: data.month,
      limit: '',
    });
    act(() => {
      result.current.form.setValue('categoryId', category.id);
      result.current.form.setValue('limit', command.limit);
    });
    const deferred = Promise.withResolvers<BudgetResult>();
    vi.mocked(saveBudget).mockReturnValueOnce(deferred.promise);
    let request: Promise<void>;
    await act(async () => {
      request = result.current.submit();
      await result.current.submit();
    });
    expect(saveBudget).toHaveBeenCalledExactlyOnceWith(command);
    expect(result.current.pending).toBe(true);
    act(() => result.current.close());
    expect(result.current.editor).not.toBeNull();
    const success = vi.spyOn(toast, 'success');
    await act(async () => {
      deferred.resolve({ ok: true });
      await request;
    });
    expect(result.current.editor).toBeNull();
    expect(success).toHaveBeenCalledWith(
      'Presupuesto guardado.',
      expect.anything(),
    );
  });

  it('prefills edits and keeps the form open when the action fails', async () => {
    const { result } = renderHook(() => useBudgets(data));
    const error = vi.spyOn(toast, 'error');
    act(() => result.current.open(monthlyBudget));
    expect(result.current.form.getValues()).toMatchObject({
      mode: 'edit',
      categoryId: category.id,
      limit: '500.00',
    });
    vi.mocked(saveBudget)
      .mockResolvedValueOnce({
        ok: false,
        message: 'Revisa el límite.',
        errors: { limit: ['Límite inválido.'] },
      })
      .mockResolvedValueOnce({ ok: false, message: 'Ocurrió un conflicto.' })
      .mockRejectedValueOnce(Error());
    await act(() => result.current.submit());
    expect(result.current.form.getFieldState('limit').error?.message).toBe(
      'Límite inválido.',
    );
    await act(() => result.current.submit());
    expect(error).toHaveBeenLastCalledWith(
      'Ocurrió un conflicto.',
      expect.anything(),
    );
    await act(() => result.current.submit());
    expect(error).toHaveBeenLastCalledWith(
      'No se pudo conectar. Inténtalo de nuevo.',
      expect.anything(),
    );
    expect(result.current.editor).not.toBeNull();
    act(() => result.current.close());
    expect(result.current.editor).toBeNull();
  });
});
