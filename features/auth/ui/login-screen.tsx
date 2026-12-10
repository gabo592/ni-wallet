'use client';

import { AppLogo } from '@/components/common/app-logo';
import { ModeToggle } from '@/components/common/mode-toggle';
import {
  Card,
  CardHeader,
  CardContent,
  CardDescription,
} from '@/components/ui/card';
import { ArrowUpRight } from 'lucide-react';
import { LoginForm } from './login-form';

export function LoginScreen() {
  return (
    <div
      id="login-screen"
      data-test-id="login-screen"
      className="flex min-h-svh flex-col bg-muted/30"
    >
      <header
        id="login-header"
        data-test-id="login-header"
        className="flex items-center justify-between px-6 py-5 sm:px-10"
      >
        <span
          id="login-access-label"
          data-test-id="login-access-label"
          className="text-sm text-muted-foreground"
        >
          Acceso a Ni Wallet
        </span>
        <ModeToggle />
      </header>
      <main
        id="login-main"
        data-test-id="login-main"
        className="flex flex-1 items-center justify-center px-5 py-5 sm:py-16"
      >
        <div
          id="login-content"
          data-test-id="login-content"
          className="w-full max-w-md"
        >
          <div
            id="login-brand"
            data-test-id="login-brand"
            className="mb-6 flex items-center justify-center gap-3"
          >
            <AppLogo width={40} height={40} />
            <span
              id="login-brand-name"
              data-test-id="login-brand-name"
              className="text-xl font-semibold tracking-tight"
            >
              Ni Wallet
            </span>
          </div>
          <Card
            id="login-card"
            data-test-id="login-card"
            aria-labelledby="login-title"
            className="gap-6 rounded-2xl py-6 shadow-sm sm:gap-8 sm:py-9"
          >
            <CardHeader
              id="login-intro"
              data-test-id="login-intro"
              className="gap-2 px-6 sm:px-9"
            >
              <p
                id="login-eyebrow"
                data-test-id="login-eyebrow"
                className="text-xs font-semibold uppercase tracking-widest text-muted-foreground"
              >
                Tu espacio financiero
              </p>
              <h1
                id="login-title"
                data-test-id="login-title"
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                Qué bueno verte de nuevo
              </h1>
              <CardDescription
                id="login-description"
                data-test-id="login-description"
                className="text-sm leading-relaxed text-muted-foreground"
              >
                Ingresa tus datos para iniciar sesión en Ni Wallet.
              </CardDescription>
            </CardHeader>
            <CardContent
              id="login-card-content"
              data-test-id="login-card-content"
              className="px-6 sm:px-9"
            >
              <LoginForm />
            </CardContent>
          </Card>
          <p
            id="login-footer"
            data-test-id="login-footer"
            className="mt-6 text-center text-xs text-muted-foreground"
          >
            Un paso más cerca de ordenar tus finanzas.
            <ArrowUpRight aria-hidden="true" className="ml-1 inline size-3.5" />
          </p>
        </div>
      </main>
    </div>
  );
}
