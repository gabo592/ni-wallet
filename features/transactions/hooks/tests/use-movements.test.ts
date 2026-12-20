import { it, expect, vi, describe, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useHistoryFilters, useMovements } from '../use-movements';
import { row, data, draft } from '../../models/tests/fixtures';
const { save, lookup, success, error } = vi.hoisted(() => ({
  save: vi.fn(),
  lookup: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock('../../server/actions', () => ({
  saveMovement: save,
  lookupRate: lookup,
}));
vi.mock('sonner', () => ({ toast: { success, error } }));
const setup = (input = data) => renderHook(() => useMovements(input)).result;
beforeEach(() => {
  save.mockResolvedValue({ ok: true });
  lookup.mockResolvedValue('36.6243');
});
describe('movement editor state', () => {
  it('starts with active choices and ignores late quotes', async () => {
    const r = setup();
    act(() => r.current.open());
    act(() => r.current.update('currency', 'NIO'));
    expect(lookup).not.toHaveBeenCalled();
    const slow = Promise.withResolvers<string>();
    lookup.mockReturnValueOnce(slow.promise);
    act(() => r.current.update('currency', 'USD'));
    expect(r.current.loading).toBe(true);
    await act(async () => r.current.update('date', '2025-01-12'));
    await act(async () => slow.resolve('12'));
    expect(r.current.values.rate).toBe('36.6243');
    act(() => r.current.update('rate', '36'));
    await act(async () => r.current.update('date', '2025-01-11'));
    expect(r.current.values.rate).toBe('36');
    act(() => r.current.useReference());
    expect(r.current.values.source).toBe('bcn');
    act(() => r.current.update('applied', '30.01'));
    act(() => r.current.update('original', '1'));
    expect(r.current.preview.rate).toBe('30.01');
    expect(r.current.after).toBe(BigInt(1999));
    act(() => r.current.update('kind', 'income'));
    expect(r.current.values.category).toBe('');
    act(() => r.current.update('account', data.accounts[1].id));
    expect(r.current.cross).toBe(false);
    act(() => r.current.update('account', data.accounts[1].id));
    expect(r.current.values.currency).toBe('USD');
  });
  it('handles missing choices, invalid dates and quote failures', async () => {
    const r = setup({ ...data, accounts: [] });
    act(() => r.current.open());
    expect(r.current.values.account).toBe('');
    act(() => r.current.update('date', ''));
    act(() => r.current.update('currency', 'USD'));
    act(() => r.current.update('date', '2999-01-01'));
    expect(lookup).not.toHaveBeenCalled();
    lookup.mockRejectedValueOnce(Error());
    await act(async () => r.current.update('date', draft.date));
    expect(r.current.loading).toBe(false);
  });
  it('confirms financial edits, handles provider failures and dismisses on success', async () => {
    const r = setup();
    act(() => r.current.open(row));
    expect(r.current.choices).toHaveLength(1);
    act(() => r.current.update('original', '2'));
    await act(() => r.current.submit());
    expect(r.current.confirm).toBe(true);
    save
      .mockResolvedValueOnce({
        ok: false,
        message: 'Error',
        errors: { original: ['Inválido'] },
      })
      .mockRejectedValueOnce(Error())
      .mockResolvedValueOnce({ ok: false, message: 'Error' });
    await act(() => r.current.submit());
    expect(r.current.form.getFieldState('original').error?.message).toBe(
      'Inválido',
    );
    await act(() => r.current.submit());
    await act(() => r.current.submit());
    expect(error).toHaveBeenCalledTimes(3);
    await act(() => r.current.submit());
    expect(success).toHaveBeenCalledOnce();
    expect(r.current.editor).toBeNull();
    await act(() => r.current.submit());
    expect(save).toHaveBeenCalledTimes(4);
  });
  it('guards pending deletion and restores the historical conversion', async () => {
    const r = setup();
    act(() =>
      r.current.open(
        {
          ...row,
          kind: 'income',
          currency: 'USD',
          rate: '36',
          source: 'manual',
          reference: '36.6243',
        },
        true,
      ),
    );
    expect(r.current.values.rate).toBe('36');
    expect(lookup).not.toHaveBeenCalled();
    const wait = Promise.withResolvers<{ ok: true }>();
    save.mockReturnValue(wait.promise);
    let pending: Promise<void>;
    await act(async () => {
      pending = r.current.submit();
      await r.current.submit();
    });
    act(() => r.current.close());
    expect(r.current.editor).not.toBeNull();
    await act(async () => {
      wait.resolve({ ok: true });
      await pending;
    });
    expect(save).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledWith({
      delete: true,
      id: row.id,
      revision: 1,
    });
  });
  it('keeps the original archived category and account denomination', async () => {
    const r = setup({
      ...data,
      categories: data.categories.map((c) => ({ ...c, archived: true })),
    });
    act(() => r.current.open(row));
    expect(r.current.options).toHaveLength(1);
    await act(() => r.current.submit());
    expect(save).toHaveBeenCalledOnce();
    act(() => r.current.close());
  });
});
describe('history filter drafts', () => {
  it('synchronizes month and specific day before navigation', () => {
    const r = renderHook(() => useHistoryFilters(data.filters)).result;
    act(() => r.current.choose('day', '2024-12-01'));
    expect(r.current.filters.month).toBe('2024-12');
    act(() => r.current.choose('month', '2025-01'));
    expect(r.current.filters.day).toBe('');
  });
});
