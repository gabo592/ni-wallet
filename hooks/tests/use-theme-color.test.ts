import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useThemeColor } from '../use-theme-color';

const state = vi.hoisted(() => ({
  resolvedTheme: undefined as string | undefined,
}));
vi.mock('next-themes', () => ({ useTheme: () => state }));

afterEach(() => {
  document.head
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.remove());
});

describe('useThemeColor', () => {
  it('preserves server defaults until resolution, then follows manual and system changes', () => {
    document.head.insertAdjacentHTML(
      'beforeend',
      '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="#171717">',
    );
    state.resolvedTheme = undefined;
    const { rerender } = renderHook(() => useThemeColor());
    const colors = () =>
      Array.from(
        document.head.querySelectorAll<HTMLMetaElement>(
          'meta[name="theme-color"]',
        ),
        (meta) => meta.content,
      );
    expect(colors()).toEqual(['#ffffff', '#171717']);
    state.resolvedTheme = 'dark';
    rerender();
    expect(colors()).toEqual(['#171717', '#171717']);
    state.resolvedTheme = 'light';
    rerender();
    expect(colors()).toEqual(['#ffffff', '#ffffff']);
  });
  it('tolerates missing theme metadata', () => {
    state.resolvedTheme = 'dark';
    expect(() => renderHook(() => useThemeColor())).not.toThrow();
  });
});
