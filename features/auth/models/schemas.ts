import z from 'zod';

const loginFormSchema = z.object({
  email: z.email('Debe proporcionar un correo electrónico válido'),
  password: z.string().min(1, 'Debe proporcionar una contraseña'),
});

const registerFormSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, 'Ingresa tu nombre')
      .max(80, 'El nombre debe tener como máximo 80 caracteres'),
    email: z.email('Debe proporcionar un correo electrónico válido'),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export { loginFormSchema, registerFormSchema };
