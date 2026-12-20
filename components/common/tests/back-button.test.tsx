import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackButton } from '../back-button';

const router = vi.hoisted(() => ({ back: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

describe('BackButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('goes back one history entry when activated', async () => {
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(2);
    const user = userEvent.setup();
    render(<BackButton id="test-back" />);
    const button = screen.getByRole('button', { name: 'Volver' });
    expect(button).toHaveAttribute('data-test-id', 'test-back');
    await user.click(button);
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('replaces a direct visit with the home page', async () => {
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(1);
    const user = userEvent.setup();
    render(<BackButton id="test-back" />);

    await user.click(screen.getByRole('button', { name: 'Volver' }));

    expect(router.replace).toHaveBeenCalledWith('/');
    expect(router.back).not.toHaveBeenCalled();
  });
});
