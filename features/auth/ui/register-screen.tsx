import { AppLogo } from '@/components/common/app-logo';
import { ModeToggle } from '@/components/common/mode-toggle';
import {
  Card,
  CardHeader,
  CardContent,
  CardDescription,
} from '@/components/ui/card';
import { RegisterForm } from './register-form';

export function RegisterScreen() {
  return (
    <div
      id="register-screen"
      data-test-id="register-screen"
      className="flex min-h-(--app-height) flex-col bg-muted/30"
    >
      <header
        id="register-header"
        data-test-id="register-header"
        className="flex items-center justify-between px-6 py-5 sm:px-10"
      >
        <span
          id="register-access-label"
          data-test-id="register-access-label"
          className="text-sm text-muted-foreground"
        >
          Acceso a Ni Wallet
        </span>
        <ModeToggle />
      </header>
      <main
        id="register-main"
        data-test-id="register-main"
        className="flex flex-1 items-center justify-center px-5 py-5 sm:py-12"
      >
        <div
          id="register-content"
          data-test-id="register-content"
          className="w-full max-w-md lg:max-w-2xl"
        >
          <div
            id="register-brand"
            data-test-id="register-brand"
            className="mb-6 flex items-center justify-center gap-3"
          >
            <AppLogo width={40} height={40} />
            <span
              id="register-brand-name"
              data-test-id="register-brand-name"
              className="text-xl font-semibold tracking-tight"
            >
              Ni Wallet
            </span>
          </div>
          <Card
            id="register-card"
            data-test-id="register-card"
            aria-labelledby="register-title"
            className="gap-6 rounded-2xl py-6 shadow-sm sm:gap-8 sm:py-9"
          >
            <CardHeader
              id="register-intro"
              data-test-id="register-intro"
              className="gap-2 px-6 sm:px-9"
            >
              <p
                id="register-eyebrow"
                data-test-id="register-eyebrow"
                className="text-xs font-semibold uppercase tracking-widest text-muted-foreground"
              >
                Tu espacio financiero
              </p>
              <h1
                id="register-title"
                data-test-id="register-title"
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                Comienza con Ni Wallet
              </h1>
              <CardDescription
                id="register-description"
                data-test-id="register-description"
                className="leading-relaxed"
              >
                Crea tu cuenta y da el primer paso para ordenar tus finanzas.
              </CardDescription>
            </CardHeader>
            <CardContent
              id="register-card-content"
              data-test-id="register-card-content"
              className="px-6 sm:px-9"
            >
              <RegisterForm />
            </CardContent>
          </Card>
          <p
            id="register-footer"
            data-test-id="register-footer"
            className="mt-6 text-center text-xs text-muted-foreground"
          >
            Tus finanzas, a tu ritmo.
          </p>
        </div>
      </main>
    </div>
  );
}
