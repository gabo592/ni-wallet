import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Solo anula el marcador de compilación de Next, no los módulos de servidor.
vi.mock('server-only', () => ({}));

afterEach(() => cleanup());

if (typeof window !== 'undefined')
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
