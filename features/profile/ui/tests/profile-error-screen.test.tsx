import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProfileErrorScreen } from '../profile-error-screen';
describe('ProfileErrorScreen', () => {
  it('renders recovery copy and invokes its retry handler', async () => {
    const onRetry = vi.fn();
    render(<ProfileErrorScreen onRetry={onRetry} />);
    expect(screen.getByText('No pudimos cargar tu perfil')).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: 'Volver a intentar' }),
    );
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
