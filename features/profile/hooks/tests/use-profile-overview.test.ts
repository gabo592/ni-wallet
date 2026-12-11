import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Mail,
  UserRound,
} from 'lucide-react';
import { useProfileOverview } from '../use-profile-overview';
import type { ProfileData } from '../../models/types';

describe('useProfileOverview', () => {
  it('prepares persisted identity, membership and read-only details', () => {
    const { result } = renderHook(() =>
      useProfileOverview({
        displayName: ' Ana de prueba ',
        email: 'ana@example.test',
        emailConfirmed: true,
        createdAt: '2026-08-20T10:00:00Z',
        avatarUrl: 'https://example.test/signed-avatar',
      }),
    );
    expect(result.current).toMatchObject({
      displayName: 'Ana de prueba',
      title: 'Ana de prueba',
      email: 'ana@example.test',
      avatarUrl: 'https://example.test/signed-avatar',
      initial: 'A',
      memberSince: 'agosto de 2026',
      confirmation: 'Correo confirmado',
      showConfirmation: true,
      ConfirmationIcon: CheckCircle2,
    });
    expect(result.current.details).toEqual([
      {
        id: 'name',
        label: 'Nombre para mostrar',
        value: 'Ana de prueba',
        icon: UserRound,
      },
      {
        id: 'email',
        label: 'Correo electrónico',
        value: 'ana@example.test',
        icon: Mail,
      },
      {
        id: 'created',
        label: 'Miembro desde',
        value: 'agosto de 2026',
        icon: CalendarDays,
      },
      {
        id: 'confirmation',
        label: 'Estado del correo',
        value: 'Correo confirmado',
        icon: CheckCircle2,
      },
    ]);
  });
  it('handles an empty name, invalid date and unconfirmed email', () => {
    const { result } = renderHook(() =>
      useProfileOverview({
        displayName: '  ',
        emailInitial: 'E',
        emailConfirmed: false,
        createdAt: 'invalid',
      }),
    );
    expect(result.current).toMatchObject({
      displayName: '',
      title: 'Tu perfil',
      email: 'Sin correo electrónico',
      initial: 'E',
      memberSince: 'No disponible',
      confirmation: 'Pendiente de confirmar',
      showConfirmation: true,
      ConfirmationIcon: Clock3,
    });
    expect(
      result.current.details.find((item) => item.id === 'name')?.value,
    ).toBe('No agregado');
    expect(
      result.current.details.find((item) => item.id === 'email')?.value,
    ).toBe('No disponible');
    expect(result.current.avatarUrl).toBeUndefined();
  });
  it('handles missing optional identity metadata without inventing data', () => {
    const { result } = renderHook(() =>
      useProfileOverview({ displayName: '' }),
    );
    expect(result.current).toMatchObject({
      initial: '?',
      memberSince: 'No disponible',
      confirmation: 'No disponible',
      showConfirmation: false,
    });
    expect(
      result.current.details.find((item) => item.id === 'confirmation')?.value,
    ).toBe('No disponible');
  });
  it('formats membership dates in UTC and uppercases Unicode initials', () => {
    const { result } = renderHook(() =>
      useProfileOverview({
        displayName: ' élena ',
        createdAt: '2026-09-01T00:30:00+02:00',
      }),
    );
    expect(result.current.initial).toBe('É');
    expect(result.current.memberSince).toBe('agosto de 2026');
  });
  it('updates the prepared data when the saved profile changes', () => {
    const initialProps: { profile: ProfileData } = {
      profile: { displayName: 'Ana', emailConfirmed: false },
    };
    const { result, rerender } = renderHook(
      ({ profile }) => useProfileOverview(profile),
      { initialProps },
    );
    rerender({
      profile: {
        displayName: 'Elena',
        email: 'elena@example.test',
        emailConfirmed: true,
        avatarUrl: 'https://example.test/new-avatar',
      },
    });
    expect(result.current).toMatchObject({
      title: 'Elena',
      initial: 'E',
      email: 'elena@example.test',
      confirmation: 'Correo confirmado',
      avatarUrl: 'https://example.test/new-avatar',
    });
  });
});
