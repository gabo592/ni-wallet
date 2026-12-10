import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { login } from '../../server/actions';
import type { LoginResult } from '../../models/types';
import { useLoginForm } from '../use-login-form';

const navigation = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('../../server/actions', () => ({ login: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
const input = { email: 'ana@example.com', password: 'password-123' };

describe('useLoginForm', () => {
  it('awaits login, prevents concurrent calls and clears the password on success', async () => {
    let resolve!: (value: LoginResult) => void;
    vi.mocked(login).mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const { result } = renderHook(useLoginForm);
    act(() => {
      result.current.form.register('password');
      result.current.form.setValue('email', input.email);
      result.current.form.setValue('password', input.password);
      result.current.togglePasswordVisibility();
    });
    let submission!: Promise<void>;
    act(() => {
      submission = result.current.form.handleSubmit(result.current.onSubmit)();
    });
    await waitFor(() => expect(login).toHaveBeenCalledOnce());
    expect(result.current.pending).toBe(true);
    await act(async () => {
      await result.current.onSubmit(input);
    });
    expect(login).toHaveBeenCalledOnce();
    await act(async () => {
      resolve({ status: 'authenticated' });
      await submission;
    });
    expect(result.current.pending).toBe(false);
    expect(result.current.form.getValues('password')).toBe('');
    expect(result.current.showPassword).toBe(false);
    expect(toast.success).toHaveBeenCalled();
    expect(navigation.replace).toHaveBeenCalledWith('/');
    expect(navigation.refresh).toHaveBeenCalled();
  });

  it('displays server errors without navigating', async () => {
    vi.mocked(login).mockResolvedValue({
      status: 'error',
      message: 'Credenciales inválidas',
      fieldErrors: { email: ['Correo inválido'] },
    });
    const { result } = renderHook(useLoginForm);
    await act(async () => {
      await result.current.onSubmit(input);
    });
    expect(result.current.form.getFieldState('email').error?.message).toBe(
      'Correo inválido',
    );
    expect(toast.error).toHaveBeenCalledWith(
      'Credenciales inválidas',
      expect.any(Object),
    );
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it('handles connection failures and allows retry', async () => {
    vi.mocked(login)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        status: 'error',
        message: 'Inténtalo de nuevo.',
      });
    const { result } = renderHook(useLoginForm);
    await act(async () => {
      await result.current.onSubmit(input);
    });
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining('Revisa tu conexión'),
      expect.any(Object),
    );
    await act(async () => {
      await result.current.onSubmit(input);
    });
    expect(login).toHaveBeenCalledTimes(2);
  });

  it('shows validation feedback without contacting Auth', () => {
    const { result } = renderHook(useLoginForm);
    act(() => {
      result.current.onInvalidSubmit();
    });
    expect(toast.error).toHaveBeenCalledWith(
      'Revisa los campos del formulario.',
      expect.any(Object),
    );
    expect(login).not.toHaveBeenCalled();
  });
});
