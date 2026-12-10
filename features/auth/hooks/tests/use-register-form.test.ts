import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { register } from '../../server/actions';
import type { RegisterResult } from '../../models/types';
import { useRegisterForm } from '../use-register-form';

const navigation = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('../../server/actions', () => ({ register: vi.fn() }));
vi.mock('sonner', () => ({
  toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() },
}));
const input = {
  displayName: 'Ana',
  email: 'ana@example.com',
  password: 'password-123',
  confirmPassword: 'password-123',
};

describe('useRegisterForm', () => {
  it('keeps isSubmitting true while awaiting the action and prevents concurrent calls', async () => {
    let resolve!: (value: RegisterResult) => void;
    vi.mocked(register).mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const { result } = renderHook(useRegisterForm);
    act(() => {
      result.current.form.register('password');
      result.current.form.register('confirmPassword');
      for (const [field, value] of Object.entries(input))
        result.current.form.setValue(field as keyof typeof input, value);
    });
    let submission!: Promise<void>;
    act(() => {
      submission = result.current.form.handleSubmit(result.current.onSubmit)();
    });
    await waitFor(() => expect(result.current.pending).toBe(true));
    await waitFor(() => expect(register).toHaveBeenCalledOnce());
    await act(async () => {
      await result.current.onSubmit(input);
    });
    expect(register).toHaveBeenCalledOnce();
    await act(async () => {
      resolve({ status: 'confirmation_required' });
      await submission;
    });
    expect(result.current.pending).toBe(false);
    expect(result.current.form.getValues('password')).toBe('');
    expect(result.current.form.getValues('confirmPassword')).toBe('');
    expect(navigation.replace).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalled();
  });

  it('shows success and navigates to the app when a session is established', async () => {
    vi.mocked(register).mockResolvedValue({ status: 'authenticated' });
    const { result } = renderHook(useRegisterForm);
    await act(async () => {
      await result.current.onSubmit(input);
    });
    expect(toast.success).toHaveBeenCalledWith(
      'Tu cuenta está lista. Sesión iniciada.',
      expect.any(Object),
    );
    expect(navigation.replace).toHaveBeenCalledWith('/');
    expect(navigation.refresh).toHaveBeenCalled();
  });

  it('displays server field errors without navigating', async () => {
    vi.mocked(register).mockResolvedValue({
      status: 'error',
      message: 'Revisa el nombre.',
      fieldErrors: { displayName: ['Nombre inválido'] },
    });
    const { result } = renderHook(useRegisterForm);
    await act(async () => {
      await result.current.onSubmit(input);
    });
    expect(
      result.current.form.getFieldState('displayName').error?.message,
    ).toBe('Nombre inválido');
    expect(toast.error).toHaveBeenCalledWith(
      'Revisa el nombre.',
      expect.any(Object),
    );
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it('handles transport failures and permits a later retry', async () => {
    vi.mocked(register)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        status: 'error',
        message: 'Servicio temporalmente no disponible.',
      });
    const { result } = renderHook(useRegisterForm);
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
    expect(register).toHaveBeenCalledTimes(2);
    expect(toast.error).toHaveBeenLastCalledWith(
      'Servicio temporalmente no disponible.',
      expect.any(Object),
    );
  });
});
