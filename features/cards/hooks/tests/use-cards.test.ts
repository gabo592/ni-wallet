import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useCards } from '../use-cards';
import { toast } from 'sonner';
import type { Workspace } from '../../models/schemas';
const { save, setDeleted } = vi.hoisted(() => ({
  save: vi.fn(),
  setDeleted: vi.fn(),
}));
vi.mock('../../server/actions', () => ({
  saveOperation: save,
  setCardDeleted: setDeleted,
}));
const a = crypto.randomUUID(),
  b = crypto.randomUUID();
const data: Workspace = {
  today: '2025-01-01',
  accounts: [
    { id: a, name: 'Banco', archived: false, currency: 'USD' },
    { id: b, name: 'Caja', archived: false, currency: 'NIO' },
  ],
  categories: [{ id: a, name: 'Comida' }],
  cards: [
    {
      id: a,
      name: 'Visa',
      brand: 'visa',
      last_four: null,
      limit_cents: 3000,
      usd: '0',
      nio: '0',
      currency: 'USD',
    },
  ],
  operations: [],
};
describe('useCards', () => {
  it('keeps card details open when deletion fails and guards dismissal during the request', async () => {
    const errors = vi.spyOn(toast, 'error').mockReturnValue('card-operation');
    const { result } = renderHook(() => useCards(data, null));
    await act(() => result.current.setStatus());
    expect(setDeleted).not.toHaveBeenCalled();
    act(() => result.current.showDetail(a));
    const pending = Promise.withResolvers<{ ok: false; message: string }>();
    setDeleted.mockReturnValueOnce(pending.promise);
    let request: Promise<void>;
    await act(async () => {
      request = result.current.setStatus();
    });
    act(() => result.current.showDetail(null));
    expect(result.current.detail?.id).toBe(a);
    expect(result.current.statusPending).toBe(true);
    await act(async () => {
      pending.resolve({
        ok: false,
        message: 'No se pudo actualizar la tarjeta.',
      });
      await request;
    });
    expect(errors).toHaveBeenLastCalledWith(
      'No se pudo actualizar la tarjeta.',
      expect.anything(),
    );
    setDeleted.mockRejectedValueOnce(Error());
    await act(() => result.current.setStatus());
    expect(errors).toHaveBeenLastCalledWith(
      'No se pudo conectar. Inténtalo de nuevo.',
      expect.anything(),
    );
    expect(result.current.statusPending).toBe(false);
  });

  it('prefills prior debt and preserves currency if an account selection is stale', () => {
    const { result } = renderHook(() =>
      useCards(
        { ...data, cards: [{ ...data.cards[0], previous_nio_cents: 125 }] },
        null,
      ),
    );
    act(() => result.current.open('edit', a));
    expect(result.current.values.previousNio).toBe('1.25');
    act(() => result.current.open('payment', a));
    act(() => result.current.update('origin', 'missing'));
    expect(result.current.values.originalCurrency).toBe('USD');
  });

  it('reconciles both denominations and guards simultaneous submissions', async () => {
    const r = renderHook(() => useCards(data, '36.5')).result;
    act(() => r.current.open('payment'));
    act(() => r.current.update('origin', null));
    expect(r.current.values.origin).toBe('');
    act(() => r.current.update('origin', b));
    act(() => r.current.update('postedCurrency', 'USD'));
    act(() => r.current.update('original', '365'));
    act(() => r.current.update('posted', '10'));
    const wait = Promise.withResolvers<{ ok: true }>();
    save.mockReturnValue(wait.promise);
    let request: Promise<void>;
    await act(async () => {
      request = r.current.submit();
      await r.current.submit();
    });
    act(() => r.current.close());
    expect(r.current.editing).toBe(true);
    await act(async () => {
      wait.resolve({ ok: true });
      await request;
    });
    expect(save).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        origin: b,
        postedCurrency: 'USD',
        originalCurrency: 'NIO',
      }),
    );
  });
  it('handles missing choices, field and transport failures', async () => {
    const r = renderHook(() =>
      useCards({ ...data, accounts: [], cards: [], categories: [] }, null),
    ).result;
    act(() => r.current.open('payment'));
    await act(() => r.current.submit());
    expect(r.current.form.getFieldState('origin').error).toBeTruthy();
    act(() => r.current.open('card'));
    act(() => {
      r.current.update('name', 'Casa');
      r.current.update('brand', 'other');
      r.current.update('limit', '10');
    });
    save
      .mockResolvedValueOnce({
        ok: false,
        message: 'Error',
        errors: { name: ['Inválido'] },
      })
      .mockResolvedValueOnce({ ok: false, message: 'Error' })
      .mockRejectedValueOnce(Error());
    await act(() => r.current.submit());
    expect(r.current.form.getFieldState('name').error?.message).toBe(
      'Inválido',
    );
    act(() => r.current.update('name', 'Otro'));
    await act(() => r.current.submit());
    await act(() => r.current.submit());
    expect(save).toHaveBeenCalledTimes(3);
    expect(r.current.editing).toBe(true);
  });
  it('warns on purchases above the estimated shared limit', () => {
    const r = renderHook(() => useCards(data, null)).result;
    act(() => r.current.open('purchase'));
    act(() => r.current.update('original', '3650'));
    expect(r.current.overLimit).toBe(false);
    act(() => r.current.setRate('36.50'));
    expect(r.current.overLimit).toBe(true);
    act(() => r.current.update('postedCurrency', 'USD'));
    act(() => r.current.update('posted', '10'));
    expect(r.current.overLimit).toBe(false);
  });
});
