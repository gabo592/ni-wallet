import { act, renderHook } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { useSidebar } from '@/components/ui/sidebar';
import { describe, expect, it, vi } from 'vitest';
import { useAppSidebar } from '../use-app-sidebar';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
vi.mock('@/components/ui/sidebar', () => ({ useSidebar: vi.fn() }));

describe('useAppSidebar', () => {
  it('updates exact route matching after navigation and closes the mobile drawer', () => {
    const setOpenMobile = vi.fn();
    vi.mocked(useSidebar).mockReturnValue({
      state: 'expanded',
      open: true,
      setOpen: vi.fn(),
      openMobile: true,
      setOpenMobile,
      isMobile: true,
      toggleSidebar: vi.fn(),
    });
    vi.mocked(usePathname).mockReturnValue('/');
    const { result, rerender } = renderHook(useAppSidebar);
    expect(result.current.isActive('/')).toBe(true);
    expect(result.current.isActive('/profile')).toBe(false);
    expect(setOpenMobile).not.toHaveBeenCalled();
    act(() => result.current.closeMobile());
    expect(setOpenMobile).toHaveBeenCalledExactlyOnceWith(false);
    vi.mocked(usePathname).mockReturnValue('/profile');
    rerender();
    expect(result.current.isActive('/')).toBe(false);
    expect(result.current.isActive('/profile')).toBe(true);
    expect(result.current.isActive('/pro')).toBe(false);
  });
});
