import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePwaRegistration } from '@/hooks/use-pwa-registration';
import { PwaRegistration } from '../pwa-registration';
vi.mock('@/hooks/use-pwa-registration', () => ({
  usePwaRegistration: vi.fn(),
}));
describe('PwaRegistration', () => {
  it('binds its lifecycle hook without rendering UI', () => {
    const { container } = render(<PwaRegistration />);
    expect(usePwaRegistration).toHaveBeenCalledOnce();
    expect(container).toBeEmptyDOMElement();
  });
});
