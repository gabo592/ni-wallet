import { createElement } from 'react';
import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { useIsMobile } from '../use-mobile';
describe('useIsMobile', () => {
  it('subscribes to breakpoint changes and cleans up', () => {
    let change!: () => void;
    const media = {
      matches: false,
      addEventListener: vi.fn((_event, cb) => {
        change = cb;
      }),
      removeEventListener: vi.fn(),
    };
    const matchMedia = vi.fn(() => media);
    vi.stubGlobal('matchMedia', matchMedia);
    const { result, unmount } = renderHook(useIsMobile);
    expect(result.current).toBe(false);
    expect(matchMedia).toHaveBeenCalledWith('(max-width: 767px)');
    act(() => {
      media.matches = true;
      change();
    });
    expect(result.current).toBe(true);
    unmount();
    expect(media.removeEventListener).toHaveBeenCalledWith('change', change);
  });
  it('uses a stable server snapshot', () => {
    const matchMedia = vi.fn(() => ({ matches: true }));
    vi.stubGlobal('matchMedia', matchMedia);
    function Probe() {
      return String(useIsMobile());
    }
    expect(renderToString(createElement(Probe))).toBe('false');
    expect(matchMedia).not.toHaveBeenCalled();
  });
  it('hydrates the server snapshot before adopting the mobile breakpoint', async () => {
    const media = {
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('matchMedia', () => media);
    const log = vi.spyOn(console, 'error');
    function Probe() {
      return createElement('span', null, String(useIsMobile()));
    }
    const container = document.createElement('div');
    container.innerHTML = renderToString(createElement(Probe));
    expect(container).toHaveTextContent('false');
    const root = await act(async () =>
      hydrateRoot(container, createElement(Probe)),
    );
    try {
      expect(container).toHaveTextContent('true');
      expect(log).not.toHaveBeenCalled();
      expect(media.addEventListener).toHaveBeenCalledWith(
        'change',
        expect.any(Function),
      );
    } finally {
      await act(async () => root.unmount());
    }
    expect(media.removeEventListener).toHaveBeenCalledWith(
      'change',
      expect.any(Function),
    );
  });
});
