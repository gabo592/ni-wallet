import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileForm } from '../profile-form';
const mocks = vi.hoisted(() => ({
  action: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock('../../server/actions', () => ({ updateProfile: mocks.action }));
vi.mock('next/navigation', () => ({ useRouter: () => mocks }));
vi.mock('sonner', () => ({ toast: mocks }));
beforeEach(() => {
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = vi.fn(() => 'blob:photo-preview');
      static revokeObjectURL = vi.fn();
    },
  );
  mocks.action.mockResolvedValue({
    status: 'success',
    profile: { displayName: 'Ana' },
  });
});
describe('ProfileForm', () => {
  it('groups controls with fieldsets and uses a responsive Field for actions', () => {
    render(<ProfileForm profile={{ displayName: 'Ana' }} />);
    expect(screen.getByRole('group', { name: 'Tu imagen' })).toBeVisible();
    expect(
      screen.getByRole('group', { name: 'Información personal' }),
    ).toBeVisible();
    expect(document.querySelector('#profile-fields')).toHaveAttribute(
      'data-slot',
      'field-group',
    );
    expect(document.querySelector('#profile-actions')).toHaveAttribute(
      'data-orientation',
      'responsive',
    );
  });
  it('accepts a selected photo and supports removing or discarding it', async () => {
    const user = userEvent.setup();
    render(<ProfileForm profile={{ displayName: 'Ana' }} />);
    const input = document.querySelector<HTMLInputElement>('#profile-avatar')!;
    await user.upload(
      input,
      new File(['photo'], 'photo.png', { type: 'image/png' }),
    );
    expect(screen.getByRole('button', { name: 'Cambiar foto' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' }),
    ).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Quitar foto' }));
    expect(screen.getByRole('button', { name: 'Subir foto' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' }),
    ).toBeDisabled();
    await user.upload(
      input,
      new File(['photo'], 'photo.png', { type: 'image/png' }),
    );
    await user.click(screen.getByRole('button', { name: 'Descartar cambios' }));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:photo-preview');
  });
  it('shows invalid photo errors and explains pending removal', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(
      <ProfileForm
        profile={{ displayName: 'Ana', avatarPath: 'own/photo.webp' }}
      />,
    );
    await user.upload(
      document.querySelector<HTMLInputElement>('#profile-avatar')!,
      new File(['svg'], 'photo.svg', { type: 'image/svg+xml' }),
    );
    expect(
      await screen.findByText('Elige una imagen JPG, PNG o WebP.'),
    ).toBeVisible();
    expect(document.querySelector('#profile-avatar')).toHaveAttribute(
      'aria-describedby',
      'profile-avatar-description profile-avatar-error',
    );
    await user.click(screen.getByRole('button', { name: 'Quitar foto' }));
    expect(
      screen.getByText('La foto se quitará al guardar los cambios.'),
    ).toBeVisible();
  });
  it('loads optional profile data without errors or account settings', () => {
    render(<ProfileForm profile={{ displayName: 'Gabriel' }} />);
    const name = screen.getByRole('textbox', {
      name: 'Nombre para mostrar (opcional)',
    });
    expect(name).toHaveValue('Gabriel');
    expect(name).toHaveAttribute('aria-invalid', 'false');
    expect(
      screen.queryByText('El nombre debe tener como máximo 80 caracteres'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' }),
    ).toBeDisabled();
    expect(
      screen.queryByLabelText(/contraseña|correo/i),
    ).not.toBeInTheDocument();
  });
  it('validates on blur and submit and connects the inline error', async () => {
    const user = userEvent.setup();
    render(<ProfileForm profile={{ displayName: '' }} />);
    const input = screen.getByRole('textbox');
    await user.type(input, 'x'.repeat(81));
    expect(input).toHaveAttribute('aria-invalid', 'false');
    await user.tab();
    expect(
      await screen.findByText('El nombre debe tener como máximo 80 caracteres'),
    ).toBeVisible();
    expect(input).toHaveAttribute(
      'aria-describedby',
      'profile-name-description profile-name-error',
    );
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(mocks.action).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalled();
  });
  it('saves a normalized name and resets its dirty state', async () => {
    const user = userEvent.setup();
    render(<ProfileForm profile={{ displayName: 'Gabriel' }} />);
    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), ' Ana ');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue('Ana'));
    expect(mocks.action).toHaveBeenCalledWith({ displayName: 'Ana' });
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' }),
    ).toBeDisabled();
  });
  it('allows clearing the optional name and discarding unsaved edits', async () => {
    mocks.action.mockResolvedValue({
      status: 'success',
      profile: { displayName: '' },
    });
    const user = userEvent.setup();
    render(<ProfileForm profile={{ displayName: 'Gabriel' }} />);
    await user.clear(screen.getByRole('textbox'));
    await user.click(screen.getByRole('button', { name: 'Descartar cambios' }));
    expect(screen.getByRole('textbox')).toHaveValue('Gabriel');
    await user.clear(screen.getByRole('textbox'));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(mocks.action).toHaveBeenCalledWith({ displayName: '' });
  });
  it('disables form controls while saving and preserves input after a provider error', async () => {
    let resolve!: (value: unknown) => void;
    mocks.action.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    render(<ProfileForm profile={{ displayName: 'Gabriel' }} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Ana' } });
    fireEvent.submit(document.querySelector('#profile-form')!);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled(),
    );
    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Descartar cambios' }),
    ).toBeDisabled();
    await act(async () => {
      resolve({
        status: 'error',
        message: 'Error seguro',
        fieldErrors: { displayName: ['Nombre inválido'] },
      });
    });
    expect(await screen.findByText('Nombre inválido')).toBeVisible();
    expect(screen.getByRole('textbox')).toHaveValue('Ana');
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' }),
    ).toBeEnabled();
  });
});
