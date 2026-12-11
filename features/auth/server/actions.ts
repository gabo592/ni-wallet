'use server';

import { flattenError } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { loginFormSchema, registerFormSchema } from '../models/schemas';
import type {
  LoginResult,
  LogoutResult,
  RegisterResult,
} from '../models/types';

export async function login(input: unknown): Promise<LoginResult> {
  const parsed = loginFormSchema.safeParse(input);

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Revisa los campos del formulario.',
      fieldErrors: flattenError(parsed.error).fieldErrors,
    };
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    return {
      status: 'error',
      message:
        'El inicio de sesión no está disponible. Falta configurar Supabase.',
    };
  }

  try {
    const supabase = await createClient();

    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error) {
      let message = 'No se pudo iniciar sesión. Inténtalo de nuevo.';

      switch (error.status === 429 ? 'rate_limited' : error.code) {
        case 'invalid_credentials':
          message = 'El correo o la contraseña son incorrectos.';
          break;
        case 'email_not_confirmed':
          message = 'Confirma tu correo electrónico antes de iniciar sesión.';
          break;
        case 'rate_limited':
          message =
            'Demasiados intentos. Espera unos minutos antes de volver a intentarlo.';
          break;
        case 'user_banned':
          message =
            'No se puede iniciar sesión con esta cuenta. Contacta con soporte.';
          break;
      }

      return { status: 'error', message };
    }

    if (!data.user || !data.session) {
      return {
        status: 'error',
        message: 'No se pudo iniciar sesión. Inténtalo de nuevo.',
      };
    }

    return { status: 'authenticated' };
  } catch {
    return {
      status: 'error',
      message:
        'No se pudo conectar con el servicio de inicio de sesión. Inténtalo de nuevo.',
    };
  }
}

export async function register(input: unknown): Promise<RegisterResult> {
  const parsed = registerFormSchema.safeParse(input);

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Revisa los campos del formulario.',
      fieldErrors: flattenError(parsed.error).fieldErrors,
    };
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    return {
      status: 'error',
      message: 'El registro no está disponible. Falta configurar Supabase.',
    };
  }

  try {
    const supabase = await createClient();

    const { displayName, email, password } = parsed.data;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });

    if (error) {
      let message = 'No se pudo completar el registro. Inténtalo de nuevo.';

      switch (error.status === 429 ? 'rate_limited' : error.code) {
        case 'rate_limited':
          message =
            'Demasiados intentos. Espera unos minutos antes de volver a intentarlo.';
          break;
        case 'weak_password':
          message =
            'La contraseña no cumple los requisitos de seguridad. Usa una contraseña más segura.';
          break;
        case 'signup_disabled':
          message =
            'El registro de nuevas cuentas no está disponible en este momento.';
          break;
        case 'email_address_invalid':
        case 'email_address_not_authorized':
          message =
            'No se puede usar ese correo para el registro. Revisa la dirección e inténtalo de nuevo.';
          break;
        case 'user_already_exists':
        case 'email_exists':
          message =
            'No se pudo registrar esta cuenta. Si ya tienes una cuenta, inicia sesión.';
          break;
      }
      return { status: 'error', message };
    }

    if (!data.user) {
      return {
        status: 'error',
        message: 'No se pudo completar el registro. Inténtalo de nuevo.',
      };
    }
    // Do not serialize sessions, tokens, full users or credential data.
    return { status: data.session ? 'authenticated' : 'confirmation_required' };
  } catch {
    return {
      status: 'error',
      message:
        'No se pudo conectar con el servicio de registro. Inténtalo de nuevo.',
    };
  }
}
export async function logout(): Promise<LogoutResult> {
  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.signOut({ scope: 'local' });

    if (error)
      return {
        status: 'error',
        message: 'No se pudo cerrar la sesión. Inténtalo de nuevo.',
      };

    return { status: 'success' };
  } catch {
    return {
      status: 'error',
      message: 'No se pudo conectar. Inténtalo de nuevo.',
    };
  }
}
