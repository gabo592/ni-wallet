'use client';

import { Controller } from 'react-hook-form';
import { Camera, Loader2, Save, Trash2 } from 'lucide-react';
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldSet,
  FieldLegend,
  FieldSeparator,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { ProfileData } from '../models/types';
import { AVATAR_MIME_TYPES } from '../models/schemas';
import { useProfileForm } from '../hooks/use-profile-form';

interface ProfileFormProps {
  profile: ProfileData;
}

export function ProfileForm({ profile }: ProfileFormProps) {
  const {
    form,
    onFormSubmit,
    resetChanges,
    pending,
    dirty,
    avatarInputRef,
    openAvatarPicker,
    onAvatarChange,
    removeAvatar,
    avatarUrl,
    avatarInitial,
    hasAvatar,
    avatarRemoved,
  } = useProfileForm(profile);

  return (
    <form
      id="profile-form"
      data-test-id="profile-form"
      noValidate
      onSubmit={onFormSubmit}
      aria-busy={pending}
    >
      <FieldGroup
        id="profile-fields"
        data-test-id="profile-fields"
        className="gap-8"
      >
        <FieldSet
          id="profile-personal-section"
          data-test-id="profile-personal-section"
          disabled={pending}
        >
          <FieldLegend className="sr-only">Información personal</FieldLegend>
          <FieldGroup>
            <Controller
              control={form.control}
              name="displayName"
              render={({ field, fieldState }) => (
                <Field
                  id="profile-name-field"
                  data-test-id="profile-name-field"
                  data-invalid={fieldState.invalid}
                  className="gap-3"
                >
                  <FieldLabel htmlFor="profile-name">
                    Nombre para mostrar{' '}
                    <span className="font-normal text-muted-foreground">
                      (opcional)
                    </span>
                  </FieldLabel>
                  <Input
                    {...field}
                    id="profile-name"
                    data-test-id="profile-name"
                    autoComplete="nickname"
                    placeholder="¿Cómo quieres que te llamemos?"
                    className="h-12 rounded-xl px-4"
                    disabled={pending}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.error
                        ? 'profile-name-description profile-name-error'
                        : 'profile-name-description'
                    }
                  />
                  <FieldDescription
                    id="profile-name-description"
                    className="text-xs leading-5"
                  >
                    Hasta 80 caracteres. Si lo dejas vacío, usaremos tu correo.
                  </FieldDescription>
                  {fieldState.error && (
                    <FieldError
                      id="profile-name-error"
                      data-test-id="profile-name-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </FieldSet>
        <FieldSet
          id="profile-avatar-section"
          data-test-id="profile-avatar-section"
          disabled={pending}
        >
          <FieldLegend className="sr-only">Tu imagen</FieldLegend>
          <FieldGroup>
            <Controller
              control={form.control}
              name="avatarFile"
              render={({ field, fieldState }) => (
                <Field
                  id="profile-avatar-field"
                  data-test-id="profile-avatar-field"
                  data-invalid={fieldState.invalid}
                  className="gap-3"
                >
                  <FieldLabel htmlFor="profile-avatar">
                    Foto de perfil{' '}
                    <span className="font-normal text-muted-foreground">
                      (opcional)
                    </span>
                  </FieldLabel>
                  <Input
                    id="profile-avatar"
                    data-test-id="profile-avatar"
                    type="file"
                    accept={AVATAR_MIME_TYPES.join(',')}
                    className="sr-only size-px! p-0!"
                    tabIndex={-1}
                    name={field.name}
                    ref={(node) => {
                      field.ref(node);
                      avatarInputRef.current = node;
                    }}
                    onBlur={field.onBlur}
                    onChange={onAvatarChange}
                    disabled={pending}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.error
                        ? 'profile-avatar-description profile-avatar-error'
                        : 'profile-avatar-description'
                    }
                  />
                  <div className="grid min-w-0 grid-cols-[80px_minmax(0,1fr)] items-center gap-4 sm:gap-5">
                    <Avatar
                      id="profile-avatar-preview"
                      data-test-id="profile-avatar-preview"
                      className="size-20! shrink-0 border border-border"
                    >
                      <AvatarImage
                        src={avatarUrl ?? undefined}
                        alt="Tu foto de perfil"
                      />
                      <AvatarFallback className="bg-primary/10 text-2xl! font-medium text-primary">
                        {avatarInitial}
                      </AvatarFallback>
                    </Avatar>
                    <Button
                      id="profile-avatar-upload"
                      data-test-id="profile-avatar-upload"
                      type="button"
                      variant="outline"
                      aria-label={hasAvatar ? 'Cambiar foto' : 'Subir foto'}
                      aria-controls="profile-avatar"
                      onClick={openAvatarPicker}
                      disabled={pending}
                      className="h-auto min-h-24 min-w-0 justify-start gap-3 rounded-xl border-dashed bg-muted/20 px-4 py-4 text-left whitespace-normal hover:bg-muted/50"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground">
                        <Camera className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm leading-5 font-medium">
                          {hasAvatar
                            ? 'Elegir otra imagen'
                            : 'Seleccionar una imagen'}
                        </span>
                        <span className="mt-1 hidden text-xs leading-5 font-normal text-muted-foreground sm:block">
                          Elige un archivo desde tu dispositivo
                        </span>
                      </span>
                    </Button>
                  </div>
                  <Field
                    orientation="horizontal"
                    className="flex-wrap justify-between gap-3"
                  >
                    <FieldDescription
                      id="profile-avatar-description"
                      className="text-xs leading-5"
                    >
                      JPG, PNG o WebP. Máximo 2 MB.
                    </FieldDescription>
                    {hasAvatar && (
                      <Button
                        id="profile-avatar-remove"
                        data-test-id="profile-avatar-remove"
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={removeAvatar}
                        disabled={pending}
                        className="text-muted-foreground"
                      >
                        <Trash2 />
                        Quitar foto
                      </Button>
                    )}
                  </Field>
                  {avatarRemoved && (
                    <p className="text-xs text-muted-foreground">
                      La foto se quitará al guardar los cambios.
                    </p>
                  )}
                  {fieldState.error && (
                    <FieldError
                      id="profile-avatar-error"
                      data-test-id="profile-avatar-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </FieldSet>
        <FieldSeparator />
        <Field
          id="profile-actions"
          data-test-id="profile-actions"
          orientation="responsive"
          className="gap-3 @md/field-group:justify-end"
        >
          <Button
            id="profile-reset"
            data-test-id="profile-reset"
            type="button"
            variant="outline"
            className="h-11 rounded-xl px-5"
            disabled={pending || !dirty}
            onClick={resetChanges}
          >
            Descartar cambios
          </Button>
          <Button
            id="profile-submit"
            data-test-id="profile-submit"
            type="submit"
            className="h-11 rounded-xl px-5"
            disabled={pending || !dirty}
          >
            {pending ? <Loader2 className="animate-spin" /> : <Save />}
            {pending ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
