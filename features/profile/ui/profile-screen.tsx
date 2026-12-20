import { Suspense } from 'react';
import { BackButton } from '@/components/common/back-button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getProfile } from '../server/queries';
import { ProfileForm } from './profile-form';
import { ProfileOverview } from './profile-overview';

async function ProfileDetails() {
  const profile = await getProfile();

  return (
    <ProfileOverview profile={profile}>
      <Card
        id="profile-details"
        data-test-id="profile-details"
        className="gap-0 py-0"
      >
        <CardHeader className="border-b px-6 py-6 sm:px-8">
          <CardTitle>
            <h2 className="text-lg font-semibold">Actualizar perfil</h2>
          </CardTitle>
          <CardDescription className="mt-1 leading-relaxed">
            Edita tu nombre y elige la foto que quieres usar en Ni Wallet.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 sm:p-8">
          <ProfileForm
            profile={{
              displayName: profile.displayName,
              avatarPath: profile.avatarPath,
              avatarUrl: profile.avatarUrl,
              emailInitial: profile.emailInitial,
            }}
          />
        </CardContent>
      </Card>
    </ProfileOverview>
  );
}

export function ProfileScreen() {
  return (
    <section
      id="profile-screen"
      data-test-id="profile-screen"
      className="mx-auto w-full min-w-0 max-w-6xl space-y-8 pb-6 lg:space-y-10 lg:pt-4"
    >
      <div>
        <div className="mb-4 -ml-2">
          <BackButton id="profile-back-button" />
        </div>
        <p className="mb-3 text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
          Perfil personal
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Mi perfil
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Consulta tu información y personaliza cómo apareces en Ni Wallet.
        </p>
      </div>
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Cargando perfil"
            className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]"
          >
            <Skeleton className="h-80 rounded-xl" />
            <div className="space-y-6">
              <Skeleton className="h-64 rounded-xl" />
              <Skeleton className="h-96 rounded-xl" />
            </div>
            <span className="sr-only">Cargando perfil…</span>
          </div>
        }
      >
        <ProfileDetails />
      </Suspense>
    </section>
  );
}
