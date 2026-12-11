'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { useGuardedSubmit } from '@/hooks/use-guarded-submit';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerFormSchema } from '../models/schemas';
import type { RegisterFormSchema } from '../models/types';
import { register } from '../server/actions';

export function useRegisterForm() {
  const router = useRouter();
  const submitting = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const form = useForm<RegisterFormSchema>({
    resolver: zodResolver(registerFormSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  function onEmailChange(event: ChangeEvent<HTMLInputElement>) {
    form.setValue('email', event.target.value, {
      shouldDirty: true,
      shouldValidate: false,
    });
  }

  function onEmailBlur() {
    form.setValue('email', form.getValues('email'), {
      shouldTouch: true,
      shouldValidate: true,
    });
  }

  function onPasswordChange(event: ChangeEvent<HTMLInputElement>) {
    form.setValue('password', event.target.value, {
      shouldDirty: true,
      shouldValidate: Boolean(
        form.formState.touchedFields.password || form.formState.isSubmitted,
      ),
    });

    if (
      form.formState.touchedFields.confirmPassword ||
      form.formState.isSubmitted
    ) {
      void form.trigger('confirmPassword');
    }
  }

  function onInvalidSubmit() {
    toast.error('Revisa los campos del formulario.', {
      id: 'register-feedback',
      testId: 'register-feedback',
    });
  }

  function togglePasswordVisibility() {
    setShowPassword((visible) => !visible);
  }

  function toggleConfirmPasswordVisibility() {
    setShowConfirmPassword((visible) => !visible);
  }

  async function onSubmit(values: RegisterFormSchema) {
    if (submitting.current) return;

    submitting.current = true;

    const feedback = { id: 'register-feedback', testId: 'register-feedback' };

    try {
      const result = await register(values);

      if (result.status === 'error') {
        for (const [field, messages] of Object.entries(
          result.fieldErrors ?? {},
        )) {
          form.setError(field as keyof RegisterFormSchema, {
            type: 'server',
            message: messages?.[0],
          });
        }

        toast.error(result.message, feedback);

        return;
      }

      form.resetField('password');
      form.resetField('confirmPassword');

      setShowPassword(false);
      setShowConfirmPassword(false);

      switch (result.status) {
        case 'confirmation_required': {
          const message =
            'Revisa tu correo para confirmar el registro. Si ya tienes una cuenta, inicia sesión.';

          toast.info(message, feedback);
          break;
        }
        case 'authenticated': {
          toast.success('Tu cuenta está lista. Sesión iniciada.', feedback);

          router.replace('/');

          router.refresh();
          break;
        }
      }
    } catch {
      const message =
        'No se pudo completar la solicitud. Revisa tu conexión e inténtalo de nuevo.';

      toast.error(message, feedback);
    } finally {
      submitting.current = false;
    }
  }

  const onFormSubmit = useGuardedSubmit((event) =>
    form.handleSubmit(onSubmit, onInvalidSubmit)(event),
  );

  return {
    onFormSubmit,
    form,
    onEmailChange,
    onEmailBlur,
    onPasswordChange,
    onInvalidSubmit,
    onSubmit,
    pending: form.formState.isSubmitting,
    showPassword,
    showConfirmPassword,
    togglePasswordVisibility,
    toggleConfirmPasswordVisibility,
  };
}
