import z from 'zod';

import { loginFormSchema, registerFormSchema } from './schemas';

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

export type {
  LoginFormSchema,
  LoginResult,
  RegisterFormSchema,
  RegisterResult,
};
