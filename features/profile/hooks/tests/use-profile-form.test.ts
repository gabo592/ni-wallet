import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useProfileForm } from '../use-profile-form';
import type { ChangeEvent } from 'react';
const mocks = vi.hoisted(() => ({
  action: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  warning: vi.fn(),
}));
vi.mock('../../server/actions', () => ({ updateProfile: mocks.action }));
vi.mock('sonner', () => ({ toast: mocks }));
vi.mock('next/navigation', () => ({ useRouter: () => mocks }));
beforeEach(() => {
  mocks.action.mockResolvedValue({
    status: 'success',
    profile: { displayName: 'Ana' },
  });
});
describe('useProfileForm', () => {
  it('saves normalized data and resets the dirty baseline', async () => {
    const { result } = renderHook(() =>
      useProfileForm({ displayName: 'Gabriel' }),
    );
    act(() =>
      result.current.form.setValue('displayName', ' Ana ', {
        shouldDirty: true,
      }),
    );
    expect(result.current.dirty).toBe(true);
    await act(async () => {
      await result.current.form.handleSubmit(result.current.onSubmit)();
    });
    expect(mocks.action).toHaveBeenCalledWith({ displayName: 'Ana' });
    expect(result.current.form.getValues()).toEqual({
      displayName: 'Ana',
      avatarFile: null,
      removeAvatar: false,
    });
    expect(result.current.dirty).toBe(false);
    expect(mocks.success).toHaveBeenCalledWith(
      'Tu perfil se actualizó correctamente.',
      { id: 'profile-feedback', testId: 'profile-feedback' },
    );
  });
  it('keeps a safe avatar fallback when the watched name field is unregistered', () => {
    const { result } = renderHook(() =>
      useProfileForm({ displayName: 'Ana', emailInitial: 'E' }),
    );
    act(() => result.current.form.unregister('displayName'));
    expect(result.current.avatarInitial).toBe('E');
    expect(mocks.action).not.toHaveBeenCalled();
  });
  it('discards unsaved changes', () => {
    const { result } = renderHook(() =>
      useProfileForm({ displayName: 'Gabriel' }),
    );
    act(() =>
      result.current.form.setValue('displayName', 'Otro', {
        shouldDirty: true,
      }),
    );
    act(() => result.current.resetChanges());
    expect(result.current.form.getValues('displayName')).toBe('Gabriel');
    expect(result.current.dirty).toBe(false);
  });
  it('reports invalid submissions without calling the action', async () => {
    const { result } = renderHook(() => useProfileForm({ displayName: '' }));
    act(() => result.current.form.setValue('displayName', 'x'.repeat(81)));
    await act(async () => {
      await result.current.form.handleSubmit(
        result.current.onSubmit,
        result.current.onInvalidSubmit,
      )();
    });
    expect(mocks.error).toHaveBeenCalledWith(
      'Revisa los campos del formulario.',
      expect.anything(),
    );
    expect(mocks.action).not.toHaveBeenCalled();
  });
  it.each([
    { status: 'error', message: 'Error seguro' },
    {
      status: 'error',
      message: 'Error seguro',
      fieldErrors: { displayName: ['Nombre inválido'] },
    },
    {
      status: 'error',
      message: 'Error seguro',
      fieldErrors: { displayName: [] },
    },
  ])('keeps inputs when saving fails: %j', async (response) => {
    mocks.action.mockResolvedValue(response);
    const { result } = renderHook(() => useProfileForm({ displayName: 'Ana' }));
    await act(async () => {
      await result.current.onSubmit({ displayName: 'Ana' });
    });
    expect(mocks.error).toHaveBeenCalledWith('Error seguro', expect.anything());
    expect(mocks.replace).not.toHaveBeenCalled();
    if (response.fieldErrors)
      expect(result.current.form.getFieldState('displayName').error?.type).toBe(
        'server',
      );
  });
  it('redirects expired sessions to login', async () => {
    mocks.action.mockResolvedValue({
      status: 'unauthenticated',
      message: 'Sesión expirada',
    });
    const { result } = renderHook(() => useProfileForm({ displayName: '' }));
    await act(async () => {
      await result.current.onSubmit({ displayName: '' });
    });
    expect(mocks.replace).toHaveBeenCalledWith('/auth/login');
    expect(mocks.refresh).toHaveBeenCalledOnce();
    expect(mocks.error).toHaveBeenCalledWith(
      'Sesión expirada',
      expect.anything(),
    );
  });
  it('handles transport failures', async () => {
    mocks.action.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useProfileForm({ displayName: '' }));
    await act(async () => {
      await result.current.onSubmit({ displayName: '' });
    });
    expect(mocks.error).toHaveBeenCalledWith(
      'No se pudo completar la solicitud. Revisa tu conexión e inténtalo de nuevo.',
      expect.anything(),
    );
  });
  it('stays pending while awaiting a save and prevents concurrent requests', async () => {
    let resolve!: (value: unknown) => void;
    mocks.action.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const { result } = renderHook(() => useProfileForm({ displayName: 'Ana' }));
    let request!: Promise<void>;
    act(() => {
      request = result.current.form.handleSubmit(result.current.onSubmit)();
    });
    await waitFor(() => expect(result.current.pending).toBe(true));
    await act(async () => {
      await result.current.onSubmit({ displayName: 'Otra' });
    });
    expect(mocks.action).toHaveBeenCalledOnce();
    await act(async () => {
      resolve({ status: 'success', profile: { displayName: 'Ana' } });
      await request;
    });
    expect(result.current.pending).toBe(false);
  });
});

describe('useProfileForm avatar editing', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'URL',
      class extends URL {
        static createObjectURL = vi.fn(() => 'blob:avatar-preview');
        static revokeObjectURL = vi.fn();
      },
    );
  });
  function event(file?: File) {
    return {
      target: { files: file ? [file] : [] },
    } as unknown as ChangeEvent<HTMLInputElement>;
  }
  const photo = () => new File(['photo'], 'avatar.png', { type: 'image/png' });
  it('creates and revokes a preview when replacing or discarding a selection', () => {
    const { result } = renderHook(() =>
      useProfileForm({ displayName: 'Ana', emailInitial: 'E' }),
    );
    act(() => result.current.onAvatarChange(event(photo())));
    expect(result.current.avatarUrl).toBe('blob:avatar-preview');
    expect(result.current.dirty).toBe(true);
    expect(result.current.hasAvatar).toBe(true);
    act(() => result.current.onAvatarChange(event(photo())));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:avatar-preview');
    act(() => result.current.resetChanges());
    expect(result.current.avatarUrl).toBeUndefined();
    expect(result.current.dirty).toBe(false);
  });
  it('cleans up an active preview on unmount', () => {
    const { result, unmount } = renderHook(() =>
      useProfileForm({ displayName: 'Ana' }),
    );
    act(() => result.current.onAvatarChange(event(photo())));
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:avatar-preview');
  });
  it('validates a selected file without a toast and preserves the saved image', () => {
    const { result } = renderHook(() =>
      useProfileForm({
        displayName: 'Ana',
        avatarPath: 'own/file.webp',
        avatarUrl: 'https://local.test/signed',
      }),
    );
    act(() =>
      result.current.onAvatarChange(
        event(new File(['svg'], 'bad.svg', { type: 'image/svg+xml' })),
      ),
    );
    expect(result.current.form.getFieldState('avatarFile').error?.message).toBe(
      'Elige una imagen JPG, PNG o WebP.',
    );
    expect(result.current.avatarUrl).toBe('https://local.test/signed');
    expect(mocks.error).not.toHaveBeenCalled();
    act(() => result.current.removeAvatar());
    expect(
      result.current.form.getFieldState('avatarFile').error,
    ).toBeUndefined();
  });
  it('ignores picker cancellation and opens the native file input', () => {
    const { result } = renderHook(() => useProfileForm({ displayName: '' }));
    act(() => result.current.onAvatarChange(event()));
    expect(result.current.dirty).toBe(false);
    const input = document.createElement('input');
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});
    result.current.avatarInputRef.current = input;
    act(() => result.current.openAvatarPicker());
    expect(click).toHaveBeenCalledOnce();
    input.value = 'old';
    act(() => result.current.resetChanges());
    expect(input.value).toBe('');
  });
  it('uses the name or email initial without an initial picture', () => {
    const { result } = renderHook(() =>
      useProfileForm({ displayName: '', emailInitial: 'E' }),
    );
    expect(result.current.avatarInitial).toBe('E');
    act(() => result.current.form.setValue('displayName', ' élena '));
    expect(result.current.avatarInitial).toBe('É');
  });
  it('removes an existing avatar only after a successful save and can discard removal', async () => {
    const { result } = renderHook(() =>
      useProfileForm({
        displayName: 'Ana',
        avatarPath: 'own/file.webp',
        avatarUrl: 'https://local.test/signed',
      }),
    );
    act(() => result.current.removeAvatar());
    expect(result.current.avatarUrl).toBeNull();
    expect(result.current.avatarRemoved).toBe(true);
    expect(mocks.action).not.toHaveBeenCalled();
    act(() => result.current.resetChanges());
    expect(result.current.avatarUrl).toBe('https://local.test/signed');
    act(() => result.current.removeAvatar());
    await act(async () => {
      await result.current.form.handleSubmit(result.current.onSubmit)();
    });
    expect(mocks.action).toHaveBeenCalledWith({
      displayName: 'Ana',
      removeAvatar: true,
    });
  });
  it('clears an unsaved file without marking the absent saved avatar for deletion', () => {
    const { result } = renderHook(() => useProfileForm({ displayName: 'Ana' }));
    act(() => result.current.onAvatarChange(event(photo())));
    act(() => result.current.removeAvatar());
    expect(result.current.avatarRemoved).toBe(false);
    expect(result.current.hasAvatar).toBe(false);
    expect(result.current.dirty).toBe(false);
  });
  it('submits the file as FormData and resets the preview with the saved signed URL', async () => {
    mocks.action.mockResolvedValue({
      status: 'success',
      profile: {
        displayName: 'Ana',
        avatarPath: 'own/new.webp',
        avatarUrl: 'https://local.test/new',
      },
    });
    const { result } = renderHook(() => useProfileForm({ displayName: 'Ana' }));
    act(() => result.current.onAvatarChange(event(photo())));
    await act(async () => {
      await result.current.form.handleSubmit(result.current.onSubmit)();
    });
    expect(mocks.action).toHaveBeenCalledWith(
      { displayName: 'Ana' },
      expect.any(FormData),
    );
    const payload = mocks.action.mock.calls[0][1] as FormData;
    expect((payload.get('avatar') as File).name).toBe('avatar.png');
    expect(result.current.avatarUrl).toBe('https://local.test/new');
    expect(result.current.dirty).toBe(false);
  });
  it('reports post-save cleanup or signing warnings with the saved baseline', async () => {
    mocks.action.mockResolvedValue({
      status: 'success',
      profile: { displayName: 'Ana', avatarPath: null, avatarUrl: null },
      warning: 'Perfil guardado con aviso.',
    });
    const { result } = renderHook(() => useProfileForm({ displayName: '' }));
    await act(async () => {
      await result.current.onSubmit({ displayName: 'Ana' });
    });
    expect(mocks.warning).toHaveBeenCalledWith('Perfil guardado con aviso.', {
      id: 'profile-feedback',
      testId: 'profile-feedback',
    });
    expect(mocks.success).not.toHaveBeenCalled();
  });
});
