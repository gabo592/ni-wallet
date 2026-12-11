import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ProfileError from '../error';
describe('ProfileError', () => {
  it('offers a safe retry without exposing error details', async () => {
    const retry = vi.fn();
    render(
      <ProfileError error={new Error('secret provider error')} retry={retry} />,
    );
    expect(screen.getByText('No pudimos cargar tu perfil')).toBeVisible();
    expect(screen.queryByText('secret provider error')).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Volver a intentar' }),
    );
    expect(retry).toHaveBeenCalledOnce();
  });
});
