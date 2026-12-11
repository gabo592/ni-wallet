'use client';

import { Controller } from 'react-hook-form';
import Link from 'next/link';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
  InputGroupButton,
} from '@/components/ui/input-group';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { useLoginForm } from '../hooks/use-login-form';

export function LoginForm() {
  const {
    form,
    onFormSubmit,
    pending,
    showPassword,
    togglePasswordVisibility,
  } = useLoginForm();

  return (
    <form
      id="login-form"
      data-test-id="login-form"
      noValidate
      onSubmit={onFormSubmit}
    >
      <p
        id="login-required-hint"
        data-test-id="login-required-hint"
        className="mb-5 text-xs text-muted-foreground"
      >
        Los campos con * son obligatorios.
      </p>
      <FieldGroup
        id="login-fields"
        data-test-id="login-fields"
        className="gap-5"
      >
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <Field
              id="login-email-field"
              data-test-id="login-email-field"
              data-invalid={fieldState.invalid}
            >
              <FieldLabel
                id="login-email-label"
                data-test-id="login-email-label"
                htmlFor="login-email"
              >
                Correo electrónico *
              </FieldLabel>
              <Input
                {...field}
                id="login-email"
                data-test-id="login-email"
                aria-required="true"
                type="email"
                className="h-12 px-3.5"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.error ? 'login-email-error' : undefined
                }
                placeholder="tu@correo.com"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
              />
              {fieldState.error && (
                <FieldError
                  id="login-email-error"
                  data-test-id="login-email-error"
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
              id="login-password-field"
              data-test-id="login-password-field"
              data-invalid={fieldState.invalid}
            >
              <FieldLabel
                id="login-password-label"
                data-test-id="login-password-label"
                htmlFor="login-password"
              >
                Contraseña *
              </FieldLabel>
              <InputGroup
                id="login-password-control"
                data-test-id="login-password-control"
                className="h-12"
              >
                <InputGroupInput
                  {...field}
                  id="login-password"
                  data-test-id="login-password"
                  aria-required="true"
                  type={showPassword ? 'text' : 'password'}
                  className="h-12 px-3.5"
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.error ? 'login-password-error' : undefined
                  }
                  placeholder="Ingresa tu contraseña"
                  autoComplete="current-password"
                />
                <InputGroupAddon
                  id="login-password-addon"
                  data-test-id="login-password-addon"
                  align="inline-end"
                >
                  <InputGroupButton
                    id="login-password-toggle"
                    data-test-id="login-password-toggle"
                    type="button"
                    size="icon-sm"
                    onClick={togglePasswordVisibility}
                    aria-label={
                      showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                    aria-pressed={showPassword}
                    aria-controls="login-password"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" />
                    ) : (
                      <Eye aria-hidden="true" />
                    )}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {fieldState.error && (
                <FieldError
                  id="login-password-error"
                  data-test-id="login-password-error"
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />
        <Field
          id="login-actions"
          data-test-id="login-actions"
          orientation="horizontal"
        >
          <Button
            id="login-submit"
            data-test-id="login-submit"
            type="submit"
            className="mt-1 h-12 w-full gap-2"
            disabled={pending}
          >
            {pending ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : null}
            {pending ? 'Iniciando sesión…' : 'Iniciar sesión'}
            {!pending && <ArrowRight aria-hidden="true" />}
          </Button>
        </Field>
      </FieldGroup>
      <div
        id="login-register"
        data-test-id="login-register"
        className="mt-7 text-center"
      >
        <Separator
          id="login-register-separator"
          data-test-id="login-register-separator"
          className="mb-6"
        />
        <p
          id="login-register-prompt"
          data-test-id="login-register-prompt"
          className="text-sm text-muted-foreground"
        >
          ¿Es tu primera vez en Ni Wallet?
        </p>
        <Button
          id="login-register-button"
          data-test-id="login-register-button"
          nativeButton={false}
          variant="outline"
          className="mt-3 h-11 w-full"
          render={<Link href="/auth/register" />}
        >
          Crear una cuenta
        </Button>
      </div>
    </form>
  );
}
