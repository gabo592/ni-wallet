import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { RegisterForm } from '../register-form';
import { register } from '../../server/actions';

const navigation = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('../../server/actions', () => ({ register: vi.fn() }));

vi.mock('sonner', () => ({
  toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() },
}));

function element(id: string) {
  return document.querySelector<HTMLElement>(`[data-test-id="${id}"]`)!;
}

describe('RegisterForm', () => {
  it.each(['name', 'email', 'password', 'confirm-password'])(
    'validates the required %s field on blur without a toast',
    async (field) => {
      const user = userEvent.setup();
      render(<RegisterForm />);
      expect(element(`register-${field}-error`)).toBeNull();
      expect(element(`register-${field}`)).toHaveAttribute(
        'aria-required',
        'true',
      );
      await user.click(element(`register-${field}`));
      await user.tab();
      await waitFor(() =>
        expect(element(`register-${field}-error`)).toBeVisible(),
      );
      expect(toast.error).not.toHaveBeenCalled();
      expect(toast.info).not.toHaveBeenCalled();
    },
  );

  it('validates email only on blur and clears the error after blurring a corrected value', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.type(element('register-email'), 'invalid');
    expect(element('register-email-error')).toBeNull();
    await user.tab();
    await waitFor(() => expect(element('register-email-error')).toBeVisible());
    await user.clear(element('register-email'));
    await user.type(element('register-email'), 'ana@example.com');
    expect(element('register-email-error')).toBeVisible();
    await user.tab();
    await waitFor(() => expect(element('register-email-error')).toBeNull());
    expect(element('register-name-error')).toBeNull();
  });

  it('revalidates confirmation when an already matching password changes', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.type(element('register-password'), 'password-123');
    await user.type(element('register-confirm-password'), 'password-123');
    await user.tab();
    await user.type(element('register-password'), '4');
    await waitFor(() =>
      expect(element('register-confirm-password-error')).toHaveTextContent(
        'Las contraseñas no coinciden',
      ),
    );
  });

  it('shows validation errors and associates them with inputs', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.click(element('register-submit'));
    await waitFor(() =>
      expect(element('register-name-error')).toHaveTextContent(
        'Ingresa tu nombre',
      ),
    );
    expect(element('register-name')).toHaveAttribute(
      'aria-describedby',
      'register-name-error',
    );
    expect(element('register-email-error')).toBeVisible();
    expect(element('register-password-error')).toBeVisible();
    expect(element('register-confirm-password-error')).toBeVisible();
    expect(element('register-status')).toBeNull();
    expect(toast.error).toHaveBeenCalledWith(
      'Revisa los campos del formulario.',
      expect.objectContaining({ id: 'register-feedback' }),
    );
  });

  it('toggles each password independently and does not submit on toggle', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.click(element('register-password-toggle'));
    expect(element('register-password')).toHaveAttribute('type', 'text');
    expect(element('register-confirm-password')).toHaveAttribute(
      'type',
      'password',
    );
    await user.click(element('register-confirm-password-toggle'));
    expect(element('register-confirm-password')).toHaveAttribute(
      'type',
      'text',
    );
    await user.click(element('register-password-toggle'));
    await user.click(element('register-confirm-password-toggle'));
    expect(element('register-password')).toHaveAttribute('type', 'password');
    expect(element('register-confirm-password')).toHaveAttribute(
      'type',
      'password',
    );
    expect(element('register-name-error')).toBeNull();
  });

  it('rejects mismatched passwords and reports email confirmation after signup', async () => {
    vi.mocked(register).mockResolvedValue({ status: 'confirmation_required' });
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.type(element('register-name'), 'Ana');
    await user.type(element('register-email'), 'ana@example.com');
    await user.type(element('register-password'), 'password-123');
    await user.type(element('register-confirm-password'), 'different-password');
    await user.click(element('register-submit'));
    await waitFor(() =>
      expect(element('register-confirm-password-error')).toHaveTextContent(
        'Las contraseñas no coinciden',
      ),
    );
    await user.clear(element('register-confirm-password'));
    await user.type(element('register-confirm-password'), 'password-123');
    await user.click(element('register-submit'));
    await waitFor(() => expect(toast.info).toHaveBeenCalled());
    expect(element('register-login-link')).toHaveAttribute(
      'href',
      '/auth/login',
    );
    expect(toast.info).toHaveBeenCalledWith(
      expect.stringContaining('Revisa tu correo'),
      expect.objectContaining({ id: 'register-feedback' }),
    );
  });
});
