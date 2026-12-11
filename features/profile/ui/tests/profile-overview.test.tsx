import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProfileOverview } from '../profile-overview';

describe('ProfileOverview', () => {
  it('renders the read-only sections before the edit slot', () => {
    render(
      <ProfileOverview
        profile={{
          displayName: 'Ana de prueba',
          email: 'ana@example.test',
          emailConfirmed: true,
          createdAt: '2026-08-20T10:00:00Z',
        }}
      >
        <form aria-label="Editar perfil" />
      </ProfileOverview>,
    );
    expect(
      screen.getByRole('heading', { name: 'Ana de prueba' }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Información de tu cuenta' }),
    ).toBeVisible();
    const summary = document.querySelector(
      '#profile-information',
    ) as HTMLElement;
    expect(within(summary).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(summary).getByText('Nombre para mostrar')).toBeVisible();
    expect(within(summary).getByText('Correo electrónico')).toBeVisible();
    expect(within(summary).getByText('Miembro desde')).toBeVisible();
    expect(within(summary).getByText('Estado del correo')).toBeVisible();
    expect(
      summary.compareDocumentPosition(
        screen.getByRole('form', { name: 'Editar perfil' }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
