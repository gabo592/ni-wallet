import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { login } from '../../server/actions';
import type { LoginResult } from '../../models/types';
import { LoginForm } from '../login-form';

const navigation = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('../../server/actions', () => ({ login: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
function element(id: string) {
  return document.querySelector<HTMLElement>(`[data-test-id="${id}"]`)!;
}

describe('LoginForm', () => {
  it('marks required fields and validates on blur without initial errors', async () => {
    render(<LoginForm />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(element('login-email')).toHaveAttribute('aria-required', 'true');
    expect(element('login-password')).toHaveAttribute('aria-required', 'true');
    expect(
      screen.getByText('Los campos con * son obligatorios.'),
    ).toBeVisible();
    expect(element('login-actions')).toHaveAttribute(
      'data-orientation',
      'horizontal',
    );
    const user = userEvent.setup();
    await user.click(element('login-email'));
    await user.tab();
    expect(
      await screen.findByText('Debe proporcionar un correo electrónico válido'),
    ).toBeVisible();
    expect(login).not.toHaveBeenCalled();
  });
  it('associates errors with invalid fields and avoids contacting Auth', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    expect(element('login-email')).not.toHaveAttribute('aria-describedby');
    expect(element('login-password')).not.toHaveAttribute('aria-describedby');
    await user.click(element('login-submit'));
    await waitFor(() => expect(element('login-email-error')).toBeVisible());
    expect(element('login-password-error')).toBeVisible();
    expect(element('login-email')).toHaveAttribute('aria-invalid', 'true');
    expect(element('login-email')).toHaveAttribute(
      'aria-describedby',
      'login-email-error',
    );
    expect(element('login-password')).toHaveAttribute(
      'aria-describedby',
      'login-password-error',
    );
    expect(login).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
    expect(element('login-register-button')).toHaveAttribute(
      'href',
      '/auth/register',
    );
  });

  it('toggles password visibility without submitting the form', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(element('login-password-toggle'));
    expect(element('login-password')).toHaveAttribute('type', 'text');
    expect(element('login-password-toggle')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(element('login-password-toggle')).toHaveAccessibleName(
      'Ocultar contraseña',
    );
    await user.click(element('login-password-toggle'));
    expect(element('login-password')).toHaveAttribute('type', 'password');
    expect(element('login-password-toggle')).toHaveAccessibleName(
      'Mostrar contraseña',
    );
    expect(login).not.toHaveBeenCalled();
  });

  it('disables submission while waiting and navigates only after successful login', async () => {
    let resolve!: (value: LoginResult) => void;
    vi.mocked(login).mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(element('login-email'), 'ana@example.com');
    await user.type(element('login-password'), 'password-123');
    await user.click(element('login-submit'));
    await waitFor(() => expect(element('login-submit')).toBeDisabled());
    expect(element('login-submit')).toHaveTextContent('Iniciando sesión…');
    expect(navigation.replace).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.submit(element('login-form'));
    });
    expect(login).toHaveBeenCalledOnce();
    expect(element('login-submit')).toBeDisabled();
    await act(async () => {
      resolve({ status: 'authenticated' });
    });
    await waitFor(() => expect(element('login-submit')).not.toBeDisabled());
    expect(navigation.replace).toHaveBeenCalledWith('/');
    expect(toast.success).toHaveBeenCalled();
  });
});
