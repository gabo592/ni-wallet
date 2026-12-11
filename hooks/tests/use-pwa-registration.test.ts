import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePwaRegistration } from '../use-pwa-registration';

const serviceWorkerDescriptor = Object.getOwnPropertyDescriptor(
  navigator,
  'serviceWorker',
);

afterEach(() => {
  if (serviceWorkerDescriptor)
    Object.defineProperty(navigator, 'serviceWorker', serviceWorkerDescriptor);
  else Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('usePwaRegistration', () => {
  it('registers the service worker in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const register = vi.fn().mockResolvedValue({});
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    });
    const { rerender } = renderHook(usePwaRegistration);
    rerender();
    await waitFor(() =>
      expect(register).toHaveBeenCalledWith('/sw.js', {
        scope: '/',
        updateViaCache: 'none',
      }),
    );
    expect(register).toHaveBeenCalledOnce();
  });

  it('reports registration errors without breaking the interface', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const error = new Error('unavailable');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register: vi.fn().mockRejectedValue(error) },
    });
    renderHook(usePwaRegistration);
    await waitFor(() =>
      expect(log).toHaveBeenCalledWith('Could not register the PWA:', error),
    );
  });

  it('does not register the service worker in development', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const register = vi.fn();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    });
    renderHook(usePwaRegistration);
    expect(register).not.toHaveBeenCalled();
  });

  it('handles browsers without service worker support', () => {
    vi.stubEnv('NODE_ENV', 'production');
    Reflect.deleteProperty(navigator, 'serviceWorker');
    expect(() => renderHook(usePwaRegistration)).not.toThrow();
  });
});
