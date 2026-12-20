import { act, renderHook } from '@testing-library/react';
import { it, describe, expect, vi } from 'vitest';
import { useAccounts } from '../use-accounts';
const { save, error, success } = vi.hoisted(() => ({
  save: vi.fn(),
  error: vi.fn(),
  success: vi.fn(),
}));
vi.mock('../../server/actions', () => ({ saveAccount: save }));
vi.mock('sonner', () => ({ toast: { error, success } }));
const account = {
  id: '30000000-0000-4000-8000-000000000003',
  name: 'Caja',
  kind: 'cash',
  icon: 'wallet',
  color: 'green',
  currency: 'NIO',
  balance_cents: '10',
  archived: false,
} as const;
function setup() {
  return renderHook(() =>
    useAccounts({ accounts: [account], defaultCurrency: 'NIO' }),
  ).result;
}
describe('useAccounts', () => {
  it('reports non-field errors and ignores a late submit after dismissal', async () => {
    const result = setup();
    act(() => result.current.edit(account));
    save.mockResolvedValueOnce({ ok: false, message: 'Sesión expirada' });
    await act(() => result.current.submit());
    expect(error).toHaveBeenCalledWith('Sesión expirada', expect.any(Object));
    act(() => result.current.close());
    await act(() => result.current.submit());
    expect(save).toHaveBeenCalledOnce();
  });
  it('keeps a failed edit open and applies validation errors', async () => {
    const result = setup();
    act(() => result.current.edit(account));
    save
      .mockResolvedValueOnce({
        ok: false,
        message: 'Error',
        errors: { name: ['Inválido'] },
      })
      .mockRejectedValueOnce(Error());
    await act(() => result.current.submit());
    expect(result.current.form.getFieldState('name').error?.message).toBe(
      'Inválido',
    );
    expect(result.current.editor?.action).toBe('edit');
    await act(() => result.current.submit());
    expect(error).toHaveBeenCalledTimes(2);
  });
  it('guards concurrent submissions and closes only after success', async () => {
    const result = setup();
    act(() => result.current.edit(account));
    const deferred = Promise.withResolvers<{ ok: true }>();
    save.mockReturnValue(deferred.promise);
    let request: Promise<void>;
    await act(async () => {
      request = result.current.submit();
      await result.current.submit();
    });
    expect(save).toHaveBeenCalledOnce();
    expect(result.current.pending).toBe(true);
    act(() => result.current.close());
    expect(result.current.editor).not.toBeNull();
    await act(async () => {
      deferred.resolve({ ok: true });
      await request;
    });
    expect(result.current.pending).toBe(false);
    expect(result.current.editor).toBeNull();
    expect(success).toHaveBeenCalledOnce();
  });
});
