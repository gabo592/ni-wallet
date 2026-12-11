import { act, renderHook } from '@testing-library/react';
import { useTheme } from 'next-themes';
import { describe, expect, it, vi } from 'vitest';
import { useModeToggle } from '../use-mode-toggle';

vi.mock('next-themes', () => ({ useTheme: vi.fn() }));

describe('useModeToggle', () => {
  it.each([
    ['selectLight', 'light'],
    ['selectDark', 'dark'],
    ['selectSystem', 'system'],
  ] as const)('sets the theme through %s', (handler, theme) => {
    const setTheme = vi.fn();
    vi.mocked(useTheme).mockReturnValue({
      setTheme,
      themes: ['light', 'dark', 'system'],
    });
    const { result } = renderHook(useModeToggle);
    expect(setTheme).not.toHaveBeenCalled();
    act(() => result.current[handler]());
    expect(setTheme).toHaveBeenCalledExactlyOnceWith(theme);
  });
});
