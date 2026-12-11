import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ProfilePage, { metadata } from '../page';
vi.mock('@/features/profile/ui/profile-screen', () => ({
  ProfileScreen: () => <p>Pantalla de perfil</p>,
}));
describe('ProfilePage', () => {
  it('composes the profile screen with a page title', () => {
    render(<ProfilePage />);
    expect(screen.getByText('Pantalla de perfil')).toBeVisible();
    expect(metadata.title).toBe('Mi perfil');
  });
});
