import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UserMenu } from '../user-menu';
const mocks = vi.hoisted(() => ({
  logout: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  setTheme: vi.fn(),
}));
vi.mock('../../server/actions', () => ({ logout: mocks.logout }));
vi.mock('next/navigation', () => ({ useRouter: () => mocks }));
vi.mock('next-themes', () => ({
  useTheme: () => ({ setTheme: mocks.setTheme }),
}));
describe('UserMenu', () => {
  const viewer = {
    name: 'Gabriel Aviles',
    email: 'gabriel@example.com',
    initial: 'G',
  };
  it('shows the initial and links to the profile screen', async () => {
    const user = userEvent.setup();
    render(<UserMenu viewer={viewer} />);
    expect(screen.getByText('G')).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Abrir menú de usuario' }),
    );
    expect(
      await screen.findByRole('menuitem', { name: 'Mi perfil' }),
    ).toHaveAttribute('href', '/profile');
    expect(screen.getByText(viewer.email)).toBeVisible();
  });
  it('changes theme using the preferences submenu', async () => {
    const user = userEvent.setup();
    render(<UserMenu viewer={viewer} />);
    await user.click(
      screen.getByRole('button', { name: 'Abrir menú de usuario' }),
    );
    await user.hover(
      await screen.findByRole('menuitem', { name: 'Preferencias de tema' }),
    );
    const radio = await screen.findByRole('menuitemradio', { name: 'Oscuro' });
    fireEvent.click(radio);
    expect(mocks.setTheme).toHaveBeenCalledWith('dark', expect.anything());
  });
  it('runs logout', async () => {
    mocks.logout.mockResolvedValue({ status: 'success' });
    const user = userEvent.setup();
    render(<UserMenu viewer={{ ...viewer, email: '' }} />);
    await user.click(
      screen.getByRole('button', { name: 'Abrir menú de usuario' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Cerrar sesión' }),
    );
    expect(mocks.replace).toHaveBeenCalledWith('/auth/login');
  });
});
