'use client';

import type { ReactNode } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { ProfileData } from '../models/types';
import { useProfileOverview } from '../hooks/use-profile-overview';

interface ProfileOverviewProps {
  profile: ProfileData;
  children: ReactNode;
}

export function ProfileOverview({ profile, children }: ProfileOverviewProps) {
  const {
    title,
    email,
    avatarUrl,
    initial,
    memberSince,
    confirmation,
    ConfirmationIcon,
    showConfirmation,
    details,
  } = useProfileOverview(profile);

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-8">
      <Card
        id="profile-identity"
        data-test-id="profile-identity"
        className="min-w-0 gap-0 overflow-hidden py-0 lg:sticky lg:top-8"
      >
        <div
          className="h-20 bg-linear-to-br from-primary/15 via-primary/5 to-muted/40"
          aria-hidden="true"
        />
        <CardContent className="flex min-w-0 flex-col items-center px-6 pb-8 text-center">
          <Avatar
            id="profile-current-avatar"
            data-test-id="profile-current-avatar"
            className="-mt-12 size-28! shrink-0 border-4 border-card shadow-sm"
          >
            <AvatarImage src={avatarUrl} alt="Foto actual del perfil" />
            <AvatarFallback className="bg-primary/10 text-4xl! font-semibold text-primary">
              {initial}
            </AvatarFallback>
          </Avatar>
          <h2 className="mt-5 max-w-full text-xl font-semibold wrap-anywhere">
            {title}
          </h2>
          <p
            id="profile-current-email"
            data-test-id="profile-current-email"
            className="mt-2 max-w-full text-sm break-all text-muted-foreground"
          >
            {email}
          </p>
          {showConfirmation && (
            <p className="mt-5 flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <ConfirmationIcon className="size-4 shrink-0 text-primary" />
              {confirmation}
            </p>
          )}
          <Separator className="my-6" />
          <p className="text-xs text-muted-foreground">Miembro desde</p>
          <p className="mt-2 text-sm font-medium">{memberSince}</p>
        </CardContent>
      </Card>
      <div className="min-w-0 space-y-6 lg:space-y-8">
        <Card
          id="profile-information"
          data-test-id="profile-information"
          className="gap-0 py-0"
        >
          <CardHeader className="border-b px-6 py-6 sm:px-8">
            <CardTitle>
              <h2 className="text-lg font-semibold">
                Información de tu cuenta
              </h2>
            </CardTitle>
            <CardDescription className="mt-1 leading-relaxed">
              Un resumen de los datos asociados a tu perfil.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 sm:p-8">
            <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
              {details.map(({ id, label, value, icon: Icon }) => (
                <div
                  key={id}
                  id={`profile-info-${id}`}
                  data-test-id={`profile-info-${id}`}
                  className="flex min-w-0 items-start gap-3 rounded-xl border border-border/70 bg-muted/20 p-4"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-xs leading-5 text-muted-foreground">
                      {label}
                    </dt>
                    <dd className="mt-1 text-sm leading-6 font-medium wrap-anywhere">
                      {value}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
        {children}
      </div>
    </div>
  );
}
