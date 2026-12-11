import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from '../app-shell';
const pathname = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ usePathname: pathname }));
describe('AppShell', () => {
  it.each([
    ['/', 'Inicio'],
    ['/profile', 'Mi perfil'],
    ['/unknown', 'Mi espacio'],
  ])('labels the header for %s and preserves its content', (path, title) => {
    pathname.mockReturnValue(path);
    render(
      <AppShell userMenu={<button>Cuenta</button>}>
        <h1>Contenido</h1>
      </AppShell>,
    );
    expect(document.querySelector('#app-header')).toHaveTextContent(title);
    expect(screen.getByRole('heading', { name: 'Contenido' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Cuenta' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Alternar navegación' }),
    ).toBeVisible();
  });
});
