import { act, renderHook } from '@testing-library/react';
import type { BaseSyntheticEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useGuardedSubmit } from '../use-guarded-submit';

describe('useGuardedSubmit', () => {
  it('awaits submission and ignores duplicate events until it finishes', async () => {
    let finish!: () => void;
    const submit = vi.fn().mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { result } = renderHook(() => useGuardedSubmit(submit));
    const event = { preventDefault: vi.fn() } as unknown as BaseSyntheticEvent;
    let request!: Promise<void>;
    act(() => {
      request = result.current(event);
    });
    await act(async () => {
      await result.current(event);
    });
    expect(submit).toHaveBeenCalledExactlyOnceWith(event);
    expect(event.preventDefault).toHaveBeenCalledTimes(2);
    await act(async () => {
      finish();
      await request;
    });
    submit.mockResolvedValue(undefined);
    await act(async () => {
      await result.current();
    });
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it('releases its guard after a failed submission and uses the latest handler', async () => {
    const failed = vi.fn().mockRejectedValue(new Error('transport'));
    const { result, rerender } = renderHook(
      ({ submit }) => useGuardedSubmit(submit),
      { initialProps: { submit: failed } },
    );
    await expect(result.current()).rejects.toThrow('transport');
    const next = vi.fn().mockResolvedValue(undefined);
    rerender({ submit: next });
    await result.current();
    expect(next).toHaveBeenCalledOnce();
  });

  it('retains its guard when the handler changes during an active submission', async () => {
    let finish!: () => void;
    const first = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const next = vi.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderHook(
      ({ submit }) => useGuardedSubmit(submit),
      { initialProps: { submit: first } },
    );
    const request = result.current();
    rerender({ submit: next });
    await result.current();
    expect(next).not.toHaveBeenCalled();
    finish();
    await request;
    await result.current();
    expect(first).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledOnce();
  });

  it('releases the guard after a handler throws before returning a promise', async () => {
    const submit = vi
      .fn<() => Promise<void>>()
      .mockImplementationOnce(() => {
        throw new Error('synchronous failure');
      })
      .mockResolvedValue(undefined);
    const { result } = renderHook(() => useGuardedSubmit(submit));
    await expect(result.current()).rejects.toThrow('synchronous failure');
    await result.current();
    expect(submit).toHaveBeenCalledTimes(2);
  });
});
