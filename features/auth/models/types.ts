import type z from 'zod';

import type { loginFormSchema, registerFormSchema } from './schemas';

export interface Viewer {
  name: string;
  email: string;
  initial: string;
  image?: string;
}

type LoginFormSchema = z.infer<typeof loginFormSchema>;

type LoginResult =
  | { status: 'authenticated' }
  | {
      status: 'error';
      message: string;
      fieldErrors?: Partial<Record<keyof LoginFormSchema, string[]>>;
    };

type RegisterFormSchema = z.infer<typeof registerFormSchema>;

type RegisterResult =
  | { status: 'confirmation_required' | 'authenticated' }
  | {
      status: 'error';
      message: string;
      fieldErrors?: Partial<Record<keyof RegisterFormSchema, string[]>>;
    };

type LogoutResult =
  { status: 'success' } | { status: 'error'; message: string };

export type {
  LoginFormSchema,
  LoginResult,
  RegisterFormSchema,
  RegisterResult,
  LogoutResult,
};
