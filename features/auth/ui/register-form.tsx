'use client';

import Link from 'next/link';
import { Controller } from 'react-hook-form';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
} from '@/components/ui/field';
import { FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
  InputGroupButton,
} from '@/components/ui/input-group';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useRegisterForm } from '../hooks/use-register-form';

export function RegisterForm() {
  const {
    form,
    onEmailChange,
    onEmailBlur,
    onPasswordChange,
    onFormSubmit,
    pending,
    showPassword,
    showConfirmPassword,
    togglePasswordVisibility,
    toggleConfirmPasswordVisibility,
  } = useRegisterForm();

  return (
    <form
      id="register-form"
      data-test-id="register-form"
      noValidate
      onSubmit={onFormSubmit}
    >
      <p
        id="register-required-hint"
        data-test-id="register-required-hint"
        className="mb-5 text-xs text-muted-foreground"
      >
        Los campos con * son obligatorios.
      </p>
      <FieldGroup
        id="register-fields"
        data-test-id="register-fields"
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:[&>[data-slot=field]:last-child:nth-child(odd)]:col-span-2"
      >
        <Controller
          control={form.control}
          name="displayName"
          render={({ field, fieldState }) => (
            <Field
              id="register-name-field"
              data-test-id="register-name-field"
              data-invalid={fieldState.invalid}
            >
              <FieldLabel
                id="register-name-label"
                data-test-id="register-name-label"
                htmlFor="register-name"
              >
                Nombre *
              </FieldLabel>
              <Input
                {...field}
                id="register-name"
                aria-required="true"
                data-test-id="register-name"
                type="text"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.error ? 'register-name-error' : undefined
                }
                placeholder="¿Cómo te llamas?"
                autoComplete="name"
                className="h-12 px-3.5"
              />

              {fieldState.error && (
                <FieldError
                  id="register-name-error"
                  data-test-id="register-name-error"
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <Field
              id="register-email-field"
              data-test-id="register-email-field"
              data-invalid={fieldState.invalid}
            >
              <FieldLabel
                id="register-email-label"
                data-test-id="register-email-label"
                htmlFor="register-email"
              >
                Correo electrónico *
              </FieldLabel>
              <Input
                {...field}
                id="register-email"
                aria-required="true"
                onChange={onEmailChange}
                onBlur={onEmailBlur}
                data-test-id="register-email"
                type="email"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.error ? 'register-email-error' : undefined
                }
                placeholder="tu@correo.com"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                className="h-12 px-3.5"
              />

              {fieldState.error && (
                <FieldError
                  id="register-email-error"
                  data-test-id="register-email-error"
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <Field
              id="register-password-field"
              data-test-id="register-password-field"
              data-invalid={fieldState.invalid}
            >
              <FieldLabel
                id="register-password-label"
                data-test-id="register-password-label"
                htmlFor="register-password"
              >
                Contraseña *
              </FieldLabel>
              <InputGroup
                id="register-password-control"
                data-test-id="register-password-control"
                className="h-12"
              >
                <InputGroupInput
                  {...field}
                  id="register-password"
                  aria-required="true"
                  onChange={onPasswordChange}
                  data-test-id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.error
                      ? 'register-password-hint register-password-error'
                      : 'register-password-hint'
                  }
                  placeholder="Crea una contraseña"
                  autoComplete="new-password"
                  className="h-12 px-3.5"
                />
                <InputGroupAddon
                  id="register-password-addon"
                  data-test-id="register-password-addon"
                  align="inline-end"
                >
                  <InputGroupButton
                    id="register-password-toggle"
                    data-test-id="register-password-toggle"
                    size="icon-sm"
                    onClick={togglePasswordVisibility}
                    aria-label={
                      showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                    aria-pressed={showPassword}
                    aria-controls="register-password"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" />
                    ) : (
                      <Eye aria-hidden="true" />
                    )}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription
                id="register-password-hint"
                data-test-id="register-password-hint"
              >
                Usa al menos 8 caracteres.
              </FieldDescription>
              {fieldState.error && (
                <FieldError
                  id="register-password-error"
                  data-test-id="register-password-error"
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="confirmPassword"
          render={({ field, fieldState }) => (
            <Field
              id="register-confirm-password-field"
              data-test-id="register-confirm-password-field"
              data-invalid={fieldState.invalid}
            >
              <FieldLabel
                id="register-confirm-password-label"
                data-test-id="register-confirm-password-label"
                htmlFor="register-confirm-password"
              >
                Confirmar contraseña *
              </FieldLabel>
              <InputGroup
                id="register-confirm-password-control"
                data-test-id="register-confirm-password-control"
                className="h-12"
              >
                <InputGroupInput
                  {...field}
                  id="register-confirm-password"
                  aria-required="true"
                  data-test-id="register-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.error
                      ? 'register-confirm-password-error'
                      : undefined
                  }
                  placeholder="Repite tu contraseña"
                  autoComplete="new-password"
                  className="h-12 px-3.5"
                />
                <InputGroupAddon
                  id="register-confirm-password-addon"
                  data-test-id="register-confirm-password-addon"
                  align="inline-end"
                >
                  <InputGroupButton
                    id="register-confirm-password-toggle"
                    data-test-id="register-confirm-password-toggle"
                    size="icon-sm"
                    onClick={toggleConfirmPasswordVisibility}
                    aria-label={
                      showConfirmPassword
                        ? 'Ocultar confirmación de contraseña'
                        : 'Mostrar confirmación de contraseña'
                    }
                    aria-pressed={showConfirmPassword}
                    aria-controls="register-confirm-password"
                  >
                    {showConfirmPassword ? (
                      <EyeOff aria-hidden="true" />
                    ) : (
                      <Eye aria-hidden="true" />
                    )}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>

              {fieldState.error && (
                <FieldError
                  id="register-confirm-password-error"
                  data-test-id="register-confirm-password-error"
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />
      </FieldGroup>
      <Field
        id="register-actions"
        data-test-id="register-actions"
        orientation="horizontal"
      >
        <Button
          id="register-submit"
          data-test-id="register-submit"
          type="submit"
          className="mt-6 h-12 w-full gap-2"
          disabled={pending}
        >
          {pending && <Loader2 aria-hidden="true" className="animate-spin" />}
          {pending ? 'Creando cuenta…' : 'Crear una cuenta'}
          {!pending && <ArrowRight aria-hidden="true" />}
        </Button>
      </Field>
      <Separator
        id="register-separator"
        data-test-id="register-separator"
        className="my-6"
      />
      <p
        id="register-login-prompt"
        data-test-id="register-login-prompt"
        className="text-center text-sm text-muted-foreground"
      >
        ¿Ya tienes una cuenta?
      </p>
      <Button
        id="register-login-link"
        data-test-id="register-login-link"
        nativeButton={false}
        variant="outline"
        className="mt-3 h-11 w-full"
        render={<Link href="/auth/login" />}
      >
        Iniciar sesión
      </Button>
    </form>
  );
}
