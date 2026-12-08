import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PwaRegistration } from '../pwa-registration';

describe('PwaRegistration', () => {
  it('registers the service worker in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const register = vi.fn().mockResolvedValue({});
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    });
    const { container } = render(<PwaRegistration />);
    await waitFor(() =>
      expect(register).toHaveBeenCalledWith('/sw.js', {
        scope: '/',
        updateViaCache: 'none',
      }),
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('reports registration errors without breaking the interface', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const error = new Error('unavailable');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register: vi.fn().mockRejectedValue(error) },
    });
    render(<PwaRegistration />);
    await waitFor(() =>
      expect(log).toHaveBeenCalledWith('No se pudo registrar la PWA:', error),
    );
  });

  it('does not register the service worker in development', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const register = vi.fn();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    });
    render(<PwaRegistration />);
    expect(register).not.toHaveBeenCalled();
  });

  it('handles browsers without service worker support', () => {
    vi.stubEnv('NODE_ENV', 'production');
    Reflect.deleteProperty(navigator, 'serviceWorker');
    expect(() => render(<PwaRegistration />)).not.toThrow();
  });
});
