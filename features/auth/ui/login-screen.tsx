import { AppLogo } from '@/components/common/app-logo';
import { ModeToggle } from '@/components/common/mode-toggle';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { LoginForm } from './login-form';

export function LoginScreen() {
  return (
    <div
      id="login-screen"
      data-test-id="login-screen"
      className="relative flex min-h-(--app-height) flex-col bg-background sm:bg-muted/40"
    >
      <header
        id="login-header"
        data-test-id="login-header"
        className="relative flex items-center justify-between px-6 pt-14 sm:justify-center sm:pt-20"
      >
        <div
          id="login-brand"
          data-test-id="login-brand"
          className="flex items-center gap-3"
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
        <div className="sm:absolute sm:top-6 sm:right-10">
          <ModeToggle className="w-10 h-10" />
        </div>
      </header>
      <main
        id="login-main"
        data-test-id="login-main"
        className="flex flex-1 justify-center px-6 pt-20 pb-12 sm:pt-8 sm:pb-16"
      >
        <div
          id="login-content"
          data-test-id="login-content"
          className="w-full max-w-123"
        >
          <Card
            id="login-card"
            data-test-id="login-card"
            aria-labelledby="login-title"
            className="gap-7 overflow-visible border-0 bg-transparent py-0 ring-0 sm:overflow-hidden sm:rounded-3xl sm:border sm:bg-card sm:py-9"
          >
            <CardHeader
              id="login-intro"
              data-test-id="login-intro"
              className="gap-2 px-0 sm:px-9"
            >
              <h1
                id="login-title"
                data-test-id="login-title"
                className="text-3xl font-bold tracking-tight"
              >
                Inicia sesión
              </h1>
            </CardHeader>
            <CardContent
              id="login-card-content"
              data-test-id="login-card-content"
              className="px-0 sm:px-9"
            >
              <LoginForm />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
