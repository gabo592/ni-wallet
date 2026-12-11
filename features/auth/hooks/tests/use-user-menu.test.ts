import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUserMenu } from '../use-user-menu';
import { useTheme } from 'next-themes';
const mocks = vi.hoisted(() => ({
  logout: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock('../../server/actions', () => ({ logout: mocks.logout }));
vi.mock('next/navigation', () => ({ useRouter: () => mocks }));
vi.mock('sonner', () => ({ toast: mocks }));
vi.mock('next-themes', () => ({ useTheme: vi.fn() }));
beforeEach(() =>
  vi.mocked(useTheme).mockReturnValue({
    setTheme: vi.fn(),
    themes: ['light', 'dark', 'system'],
  }),
);
describe('useUserMenu', () => {
  it.each([undefined, 'dark'])(
    'exposes the current theme with a system fallback: %s',
    (theme) => {
      const setTheme = vi.fn();
      vi.mocked(useTheme).mockReturnValue({
        theme,
        setTheme,
        themes: ['light', 'dark', 'system'],
      });
      const { result } = renderHook(useUserMenu);
      expect(result.current.theme).toBe(theme ?? 'system');
      act(() => result.current.setTheme('light'));
      expect(setTheme).toHaveBeenCalledWith('light');
    },
  );
  it('navigates after logout', async () => {
    mocks.logout.mockResolvedValue({ status: 'success' });
    const { result } = renderHook(useUserMenu);
    await act(async () => {
      await result.current.onLogout();
    });
    expect(mocks.replace).toHaveBeenCalledWith('/auth/login');
    expect(mocks.refresh).toHaveBeenCalled();
    expect(mocks.success).toHaveBeenCalled();
    expect(result.current.pending).toBe(false);
  });
  it.each(['provider', 'transport'])(
    'handles %s failure without navigating',
    async (kind) => {
      if (kind === 'provider')
        mocks.logout.mockResolvedValue({
          status: 'error',
          message: 'Error seguro',
        });
      else mocks.logout.mockRejectedValue(new Error('network'));
      const { result } = renderHook(useUserMenu);
      await act(async () => {
        await result.current.onLogout();
      });
      expect(mocks.error).toHaveBeenCalled();
      expect(mocks.replace).not.toHaveBeenCalled();
      expect(result.current.pending).toBe(false);
    },
  );
  it('guards concurrent requests and stays pending', async () => {
    let resolve!: (v: { status: 'success' }) => void;
    mocks.logout.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const { result } = renderHook(useUserMenu);
    let request!: Promise<void>;
    act(() => {
      request = result.current.onLogout();
    });
    await waitFor(() => expect(result.current.pending).toBe(true));
    await act(async () => {
      await result.current.onLogout();
    });
    expect(mocks.logout).toHaveBeenCalledOnce();
    expect(result.current.pending).toBe(true);
    await act(async () => {
      resolve({ status: 'success' });
      await request;
    });
  });
});
