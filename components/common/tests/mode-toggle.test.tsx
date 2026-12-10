import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useTheme } from 'next-themes';
import { ModeToggle } from '../mode-toggle';

vi.mock('next-themes', () => ({ useTheme: vi.fn() }));

describe('ModeToggle', () => {
  it.each([
    ['light', 'Claro'],
    ['dark', 'Oscuro'],
    ['system', 'Sistema'],
  ])('selects the %s theme', async (theme, label) => {
    const setTheme = vi.fn();
    vi.mocked(useTheme).mockReturnValue({
      setTheme,
      themes: ['light', 'dark', 'system'],
    });
    const user = userEvent.setup();
    render(<ModeToggle />);
    await user.click(document.querySelector('[data-test-id="theme-toggle"]')!);
    await user.click(await screen.findByRole('menuitem', { name: label }));
    expect(setTheme).toHaveBeenCalledWith(theme);
  });
});
