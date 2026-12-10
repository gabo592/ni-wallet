import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { Toaster } from '../sonner';

vi.mock('next-themes', () => ({ useTheme: vi.fn() }));

afterEach(() => {
  act(() => {
    toast.dismiss();
  });
});

describe('Toaster', () => {
  it.each(['light', 'dark', undefined] as const)(
    'uses the theme preference: %s',
    async (theme) => {
      vi.mocked(useTheme).mockReturnValue({
        theme,
        themes: ['light', 'dark', 'system'],
        setTheme: vi.fn(),
      });
      render(<Toaster richColors containerAriaLabel="Notificaciones" />);
      act(() => {
        toast.info('Información', {
          testId: 'theme-toast',
          duration: Infinity,
        });
      });
      expect(await screen.findByTestId('theme-toast')).toHaveAttribute(
        'data-rich-colors',
        'true',
      );
      expect(
        screen.getByTestId('theme-toast').closest('[data-sonner-toaster]'),
      ).toHaveAttribute('data-sonner-theme', theme ?? 'light');
    },
  );

  it.each(['success', 'info', 'warning', 'error', 'loading'] as const)(
    'renders %s feedback with its icon',
    async (intent) => {
      vi.mocked(useTheme).mockReturnValue({
        theme: 'light',
        themes: ['light'],
        setTheme: vi.fn(),
      });
      render(<Toaster richColors />);
      act(() => {
        toast[intent]('Resultado', {
          testId: 'intent-toast',
          duration: Infinity,
        });
      });
      const notification = await screen.findByTestId('intent-toast');
      expect(notification).toHaveAttribute('data-type', intent);
      expect(notification).toHaveTextContent('Resultado');
      expect(notification.querySelector('[data-icon] svg')).toBeInTheDocument();
    },
  );
});
