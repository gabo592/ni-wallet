import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProfileScreen } from '../profile-screen';
const query = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn() }) }));
vi.mock('../../server/queries', () => ({ getProfile: query }));
vi.mock('../profile-form', () => ({
  ProfileForm: ({ profile }: { profile: { displayName: string } }) => (
    <p>Nombre: {profile.displayName}</p>
  ),
}));
describe('ProfileScreen', () => {
  it('streams the persisted summary before the editable profile', async () => {
    query.mockResolvedValue({ displayName: 'Gabriel' });
    const tree = ProfileScreen();
    const boundary = tree.props.children[1];
    render(tree.props.children[0]);
    render(boundary.props.fallback);
    expect(screen.getByRole('button', { name: 'Volver' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Mi perfil' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveAccessibleName('Cargando perfil');
    render(await boundary.props.children.type());
    expect(screen.getByText('Nombre: Gabriel')).toBeVisible();
    expect(document.querySelector('#profile-information')).toBeVisible();
    expect(document.querySelector('#profile-details')).toHaveTextContent(
      'Actualizar perfil',
    );
  });
});
