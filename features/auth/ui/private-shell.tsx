import { Suspense, type PropsWithChildren } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { Skeleton } from '@/components/ui/skeleton';
import { getViewer } from '../server/queries';
import { UserMenu } from './user-menu';

async function AuthenticatedShell({ children }: PropsWithChildren) {
  const viewer = await getViewer();

  return (
    <AppShell userMenu={<UserMenu viewer={viewer} />}>{children}</AppShell>
  );
}

export function PrivateShell({ children }: PropsWithChildren) {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-label="Cargando tu espacio"
          className="space-y-6 p-6"
        >
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-48 w-full max-w-3xl" />
          <span className="sr-only">Cargando tu espacio…</span>
        </div>
      }
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
