'use client';

import { useRef, useState } from 'react';
import { useGuardedSubmit } from '@/hooks/use-guarded-submit';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { LoginFormSchema } from '../models/types';
import { loginFormSchema } from '../models/schemas';
import { login } from '../server/actions';

export const useLoginForm = () => {
  const router = useRouter();
  const submitting = useRef(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginFormSchema>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });

  function onInvalidSubmit() {
    toast.error('Revisa los campos del formulario.', {
      id: 'login-feedback',
      testId: 'login-feedback',
    });
  }

  async function onSubmit(values: LoginFormSchema) {
    if (submitting.current) return;

    submitting.current = true;

    const feedback = { id: 'login-feedback', testId: 'login-feedback' };

    try {
      const result = await login(values);

      switch (result.status) {
        case 'error':
          for (const [field, messages] of Object.entries(
            result.fieldErrors ?? {},
          )) {
            form.setError(field as keyof LoginFormSchema, {
              type: 'server',
              message: messages?.[0],
            });
          }
          toast.error(result.message, feedback);
          break;
        case 'authenticated':
          form.resetField('password');
          setShowPassword(false);
          toast.success(
            'Sesión iniciada. ¡Qué bueno verte de nuevo!',
            feedback,
          );
          router.replace('/');
          router.refresh();
          break;
      }
    } catch {
      toast.error(
        'No se pudo completar la solicitud. Revisa tu conexión e inténtalo de nuevo.',
        feedback,
      );
    } finally {
      submitting.current = false;
    }
  }

  function togglePasswordVisibility() {
    setShowPassword((visible) => !visible);
  }

  const onFormSubmit = useGuardedSubmit((event) =>
    form.handleSubmit(onSubmit, onInvalidSubmit)(event),
  );

  return {
    onFormSubmit,
    form,
    onSubmit,
    onInvalidSubmit,
    pending: form.formState.isSubmitting,
    showPassword,
    togglePasswordVisibility,
  };
};
