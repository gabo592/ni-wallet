import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '@/lib/supabase/server';
import { login, register, logout } from '../actions';

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }));
const signOut = vi.fn();
const signUp = vi.fn();
const signInWithPassword = vi.fn();
const input = {
  displayName: ' Ana ',
  email: 'ana@example.com',
  password: 'password-123',
  confirmPassword: 'password-123',
};

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://test.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
  vi.mocked(createClient).mockResolvedValue({
    auth: { signUp, signInWithPassword, signOut },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
});

describe('login', () => {
  const credentials = { email: 'ana@example.com', password: 'password-123' };

  it('rejects invalid input before contacting Auth', async () => {
    expect(await login({ email: 'invalid', password: '' })).toMatchObject({
      status: 'error',
      fieldErrors: { email: expect.any(Array), password: expect.any(Array) },
    });
    expect(createClient).not.toHaveBeenCalled();
  });

  it('reports missing configuration', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '');
    expect(await login(credentials)).toMatchObject({
      status: 'error',
      message: expect.stringContaining('Falta configurar Supabase'),
    });
    expect(createClient).not.toHaveBeenCalled();
  });

  it('signs in without returning sessions or user data', async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: 'id' }, session: { access_token: 'private' } },
      error: null,
    });
    expect(await login(credentials)).toEqual({ status: 'authenticated' });
    expect(signInWithPassword).toHaveBeenCalledWith(credentials);
  });

  it.each([
    [
      { code: 'invalid_credentials' },
      'El correo o la contraseña son incorrectos.',
    ],
    [{ code: 'email_not_confirmed' }, 'Confirma tu correo'],
    [{ status: 429 }, 'Demasiados intentos'],
    [{ code: 'user_banned' }, 'No se puede iniciar sesión con esta cuenta'],
    [{ code: 'unexpected' }, 'No se pudo iniciar sesión'],
  ])(
    'maps Auth errors without leaking provider details: %s',
    async (error, message) => {
      signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: { ...error, message: 'private details' },
      });
      expect(await login(credentials)).toEqual({
        status: 'error',
        message: expect.stringContaining(message),
      });
    },
  );

  it.each([
    { user: null, session: {} },
    { user: {}, session: null },
  ])('rejects an incomplete session: %s', async (data) => {
    signInWithPassword.mockResolvedValue({ data, error: null });
    expect(await login(credentials)).toMatchObject({ status: 'error' });
  });

  it('handles unexpected connection failures', async () => {
    vi.mocked(createClient).mockRejectedValue(new Error('private details'));
    expect(await login(credentials)).toEqual({
      status: 'error',
      message:
        'No se pudo conectar con el servicio de inicio de sesión. Inténtalo de nuevo.',
    });
  });
});

describe('register', () => {
  it('validates server input before contacting Supabase', async () => {
    expect(
      await register({ ...input, confirmPassword: 'mismatch' }),
    ).toMatchObject({
      status: 'error',
      fieldErrors: { confirmPassword: ['Las contraseñas no coinciden'] },
    });
    expect(await register(null)).toMatchObject({ status: 'error' });
    expect(createClient).not.toHaveBeenCalled();
  });

  it('fails clearly when configuration is missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    expect(await register(input)).toMatchObject({
      status: 'error',
      message: expect.stringContaining('Falta configurar Supabase'),
    });
    expect(createClient).not.toHaveBeenCalled();
  });

  it.each([null, { access_token: 'private-token' }])(
    'sends only signup fields and returns no credentials: %s',
    async (session) => {
      signUp.mockResolvedValue({
        data: { user: { id: 'user-id' }, session },
        error: null,
      });
      expect(await register(input)).toEqual({
        status: session ? 'authenticated' : 'confirmation_required',
      });
      expect(signUp).toHaveBeenCalledWith({
        email: input.email,
        password: input.password,
        options: { data: { display_name: 'Ana' } },
      });
    },
  );

  it.each([
    [{ status: 429 }, 'Demasiados intentos'],
    [{ code: 'weak_password' }, 'contraseña más segura'],
    [{ code: 'signup_disabled' }, 'no está disponible'],
    [{ code: 'email_address_invalid' }, 'No se puede usar ese correo'],
    [{ code: 'email_address_not_authorized' }, 'No se puede usar ese correo'],
    [{ code: 'user_already_exists' }, 'inicia sesión'],
    [{ code: 'email_exists' }, 'inicia sesión'],
    [{ code: 'unexpected' }, 'No se pudo completar'],
  ])(
    'maps provider errors without exposing details: %s',
    async (error, message) => {
      signUp.mockResolvedValue({
        data: { user: null, session: null },
        error: { ...error, message: 'private provider details' },
      });
      expect(await register(input)).toEqual({
        status: 'error',
        message: expect.stringContaining(message),
      });
    },
  );

  it('handles missing users and unexpected failures', async () => {
    signUp.mockResolvedValue({
      data: { user: null, session: null },
      error: null,
    });
    expect(await register(input)).toMatchObject({ status: 'error' });
    vi.mocked(createClient).mockRejectedValue(new Error('private details'));
    expect(await register(input)).toEqual({
      status: 'error',
      message:
        'No se pudo conectar con el servicio de registro. Inténtalo de nuevo.',
    });
  });
});
describe('logout', () => {
  it('clears the current session without serializing credentials', async () => {
    signOut.mockResolvedValue({ error: null });
    expect(await logout()).toEqual({ status: 'success' });
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
  it('returns a safe provider error', async () => {
    signOut.mockResolvedValue({ error: {} });
    expect((await logout()).status).toBe('error');
  });
  it('handles transport errors', async () => {
    signOut.mockRejectedValue(new Error('secret'));
    expect((await logout()).status).toBe('error');
  });
});
