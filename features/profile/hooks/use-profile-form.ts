'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useGuardedSubmit } from '@/hooks/use-guarded-submit';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { profileFormSchema, avatarFileSchema } from '../models/schemas';
import type { ProfileData, ProfileFormValues } from '../models/types';
import { updateProfile } from '../server/actions';

export function useProfileForm(profile: ProfileData) {
  const router = useRouter();
  const submitting = useRef(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrl = useRef<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [savedProfile, setSavedProfile] = useState(profile);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      displayName: profile.displayName,
      avatarFile: null,
      removeAvatar: false,
    },
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });

  const name = useWatch({ control: form.control, name: 'displayName' });
  const file = useWatch({ control: form.control, name: 'avatarFile' });
  const removed = useWatch({ control: form.control, name: 'removeAvatar' });
  const feedback = { id: 'profile-feedback', testId: 'profile-feedback' };

  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    },
    [],
  );

  function clearPreview() {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setPreviewUrl(null);
    if (avatarInputRef.current) avatarInputRef.current.value = '';
  }

  function onAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    clearPreview();
    form.setValue('avatarFile', selected, { shouldDirty: true });
    form.setValue('removeAvatar', false);
    const parsed = avatarFileSchema.safeParse(selected);
    if (!parsed.success) {
      form.setError('avatarFile', {
        type: 'validate',
        message: parsed.error.issues[0].message,
      });
      return;
    }
    form.clearErrors('avatarFile');
    const url = URL.createObjectURL(selected);
    objectUrl.current = url;
    setPreviewUrl(url);
  }

  function openAvatarPicker() {
    avatarInputRef.current?.click();
  }

  function removeAvatar() {
    clearPreview();
    form.setValue('avatarFile', null, { shouldDirty: true });
    form.setValue('removeAvatar', !!savedProfile.avatarPath, {
      shouldDirty: true,
    });
    form.clearErrors('avatarFile');
  }

  function onInvalidSubmit() {
    toast.error('Revisa los campos del formulario.', feedback);
  }

  async function onSubmit(values: ProfileFormValues) {
    if (submitting.current) return;

    submitting.current = true;

    try {
      const input = {
        displayName: values.displayName,
        ...(values.removeAvatar ? { removeAvatar: true } : {}),
      };

      let result;

      if (values.avatarFile) {
        const payload = new FormData();

        payload.set('avatar', values.avatarFile);

        result = await updateProfile(input, payload);
      } else {
        result = await updateProfile(input);
      }

      switch (result.status) {
        case 'success':
          clearPreview();
          setSavedProfile(result.profile);
          form.reset({
            displayName: result.profile.displayName,
            avatarFile: null,
            removeAvatar: false,
          });
          if (result.warning) toast.warning(result.warning, feedback);
          else toast.success('Tu perfil se actualizó correctamente.', feedback);
          break;
        case 'unauthenticated':
          toast.error(result.message, feedback);
          router.replace('/auth/login');
          router.refresh();
          break;
        case 'error':
          for (const [field, messages] of Object.entries(
            result.fieldErrors ?? {},
          ))
            form.setError(field as keyof ProfileFormValues, {
              type: 'server',
              message: messages?.[0],
            });
          toast.error(result.message, feedback);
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
  function resetChanges() {
    clearPreview();
    form.reset();
  }
  const onFormSubmit = useGuardedSubmit((event) =>
    form.handleSubmit(onSubmit, onInvalidSubmit)(event),
  );

  return {
    onFormSubmit,
    form,
    onSubmit,
    onInvalidSubmit,
    resetChanges,
    avatarInputRef,
    openAvatarPicker,
    onAvatarChange,
    removeAvatar,
    avatarUrl: removed ? null : (previewUrl ?? savedProfile.avatarUrl),
    avatarInitial:
      Array.from(name?.trim() ?? '')[0]?.toLocaleUpperCase('es') ||
      savedProfile.emailInitial ||
      '?',
    hasAvatar: !!file || (!!savedProfile.avatarPath && !removed),
    avatarRemoved: !!removed,
    pending: form.formState.isSubmitting,
    dirty: form.formState.isDirty || !!file || !!removed,
  };
}
