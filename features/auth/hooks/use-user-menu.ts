'use client';

import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { logout } from '../server/actions';

export function useUserMenu() {
  const router = useRouter();
  const submitting = useRef(false);
  const form = useForm();
  const { theme, setTheme } = useTheme();

  async function submitLogout() {
    const feedback = { id: 'logout-feedback', testId: 'logout-feedback' };

    try {
      const result = await logout();

      switch (result.status) {
        case 'error':
          toast.error(result.message, feedback);
          break;
        case 'success':
          toast.success('Sesión cerrada.', feedback);
          router.replace('/auth/login');
          router.refresh();
          break;
      }
    } catch {
      toast.error(
        'No se pudo completar la solicitud. Inténtalo de nuevo.',
        feedback,
      );
    }
  }

  async function onLogout() {
    if (submitting.current) return;
    submitting.current = true;
    try {
      await form.handleSubmit(submitLogout)();
    } finally {
      submitting.current = false;
    }
  }

  return {
    onLogout,
    pending: form.formState.isSubmitting,
    theme: theme ?? 'system',
    setTheme,
  };
}
