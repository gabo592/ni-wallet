'use client';

import { useMemo } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Mail,
  UserRound,
} from 'lucide-react';
import type { ProfileData } from '../models/types';

export function useProfileOverview(profile: ProfileData) {
  return useMemo(() => {
    const displayName = profile.displayName.trim();

    const initial =
      Array.from(displayName)[0]?.toLocaleUpperCase('es') ||
      profile.emailInitial ||
      '?';

    const created = profile.createdAt ? new Date(profile.createdAt) : null;

    const memberSince =
      created && !Number.isNaN(created.getTime())
        ? new Intl.DateTimeFormat('es-NI', {
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          }).format(created)
        : 'No disponible';

    const confirmation =
      profile.emailConfirmed === true
        ? 'Correo confirmado'
        : profile.emailConfirmed === false
          ? 'Pendiente de confirmar'
          : 'No disponible';

    const ConfirmationIcon = profile.emailConfirmed ? CheckCircle2 : Clock3;

    const details = [
      {
        id: 'name',
        label: 'Nombre para mostrar',
        value: displayName || 'No agregado',
        icon: UserRound,
      },
      {
        id: 'email',
        label: 'Correo electrónico',
        value: profile.email || 'No disponible',
        icon: Mail,
      },
      {
        id: 'created',
        label: 'Miembro desde',
        value: memberSince,
        icon: CalendarDays,
      },
      {
        id: 'confirmation',
        label: 'Estado del correo',
        value: confirmation,
        icon: ConfirmationIcon,
      },
    ];

    return {
      displayName,
      title: displayName || 'Tu perfil',
      email: profile.email || 'Sin correo electrónico',
      avatarUrl: profile.avatarUrl ?? undefined,
      initial,
      memberSince,
      confirmation,
      ConfirmationIcon,
      showConfirmation: profile.emailConfirmed !== undefined,
      details,
    };
  }, [profile]);
}
