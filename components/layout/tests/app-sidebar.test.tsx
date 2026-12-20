import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppSidebar } from '../app-sidebar';
import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';

const pathname = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ usePathname: pathname }));
vi.mock('../sidebar-items', async (importOriginal) => {
  const original = await importOriginal<typeof import('../sidebar-items')>();
  return {
    sidebarItems: [
      ...original.sidebarItems,
      {
        id: 'example',
        icon: original.sidebarItems[0].icon,
        text: 'Ejemplo',
        href: '/example',
      },
    ],
  };
});
describe('AppSidebar', () => {
  beforeEach(() => pathname.mockReturnValue('/'));
  it('renders configured links and the application logo', async () => {
    render(
      <TooltipProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </TooltipProvider>,
    );
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Categorías' })).toHaveAttribute(
      'href',
      '/categories',
    );
    expect(screen.getByRole('link', { name: 'Ejemplo' })).toHaveAttribute(
      'href',
      '/example',
    );
    expect(screen.getByRole('link', { name: 'Ejemplo' })).not.toHaveAttribute(
      'aria-current',
    );
    const logo = screen.getByRole('img', { name: 'Logo' });
    expect(logo).toHaveAttribute('width', '24');
    expect(logo).toHaveAttribute('height', '24');
    const user = userEvent.setup();
    await user.click(screen.getByRole('link', { name: 'Inicio' }));
    await user.click(screen.getByRole('link', { name: 'Ni Wallet, inicio' }));
  });
  it('updates the active option from the current pathname', () => {
    pathname.mockReturnValue('/example');
    render(
      <TooltipProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </TooltipProvider>,
    );
    expect(screen.getByRole('link', { name: 'Ejemplo' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute(
      'aria-current',
    );
  });
});
