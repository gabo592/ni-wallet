import { render, screen } from '@testing-library/react';
import type { PropsWithChildren, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { PrivateShell } from '../private-shell';
const query = vi.hoisted(() => vi.fn());
vi.mock('../../server/queries', () => ({ getViewer: query }));
vi.mock('../user-menu', () => ({
  UserMenu: ({ viewer }: { viewer: { name: string } }) => (
    <button>{viewer.name}</button>
  ),
}));
vi.mock('@/components/layout/app-shell', () => ({
  AppShell: ({
    children,
    userMenu,
  }: PropsWithChildren<{ userMenu: ReactNode }>) => (
    <main>
      {userMenu}
      {children}
    </main>
  ),
}));
describe('PrivateShell', () => {
  it('wraps private routes in an authenticated shell with a loading boundary', async () => {
    query.mockResolvedValue({ name: 'Gabriel' });
    const boundary = PrivateShell({ children: <p>Contenido privado</p> });
    render(boundary.props.fallback);
    expect(screen.getByRole('status')).toHaveAccessibleName(
      'Cargando tu espacio',
    );
    render(await boundary.props.children.type(boundary.props.children.props));
    expect(screen.getByRole('button', { name: 'Gabriel' })).toBeVisible();
    expect(screen.getByText('Contenido privado')).toBeVisible();
  });
});
