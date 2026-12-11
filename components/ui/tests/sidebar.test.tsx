import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import * as S from '../sidebar';
import { TooltipProvider } from '../tooltip';

function Contents() {
  return (
    <>
      <S.SidebarHeader>Marca</S.SidebarHeader>
      <S.SidebarInput aria-label="Buscar" />
      <S.SidebarSeparator />
      <S.SidebarContent>
        <S.SidebarGroup>
          <S.SidebarGroupLabel render={<h2 />}>Grupo</S.SidebarGroupLabel>
          <S.SidebarGroupAction render={<button />}>
            Agregar
          </S.SidebarGroupAction>
          <S.SidebarGroupContent>
            <S.SidebarMenu>
              <S.SidebarMenuItem>
                <S.SidebarMenuButton tooltip="Inicio" isActive>
                  Inicio
                </S.SidebarMenuButton>
                <S.SidebarMenuAction showOnHover>Editar</S.SidebarMenuAction>
                <S.SidebarMenuBadge>2</S.SidebarMenuBadge>
                <S.SidebarMenuSub>
                  <S.SidebarMenuSubItem>
                    <S.SidebarMenuSubButton
                      render={<a href="#sub" />}
                      isActive
                      size="sm"
                    >
                      Submenú
                    </S.SidebarMenuSubButton>
                  </S.SidebarMenuSubItem>
                </S.SidebarMenuSub>
              </S.SidebarMenuItem>
            </S.SidebarMenu>
            <S.SidebarMenuSkeleton showIcon />
            <S.SidebarMenuSkeleton />
          </S.SidebarGroupContent>
        </S.SidebarGroup>
      </S.SidebarContent>
      <S.SidebarFooter>Pie</S.SidebarFooter>
      <S.SidebarRail />
    </>
  );
}
describe('Sidebar', () => {
  it('composes its primitives and toggles through button and keyboard', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <S.SidebarProvider>
          <S.Sidebar collapsible="icon">
            <Contents />
          </S.Sidebar>
          <S.SidebarInset>
            <S.SidebarTrigger />
          </S.SidebarInset>
        </S.SidebarProvider>
      </TooltipProvider>,
    );
    expect(screen.getByRole('textbox')).toHaveAccessibleName('Buscar');
    await user.click(
      document.querySelector<HTMLButtonElement>(
        '[data-slot="sidebar-trigger"]',
      )!,
    );
    expect(
      document.querySelector('[data-state="collapsed"]'),
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    expect(
      document.querySelector('[data-state="expanded"]'),
    ).toBeInTheDocument();
    await user.click(screen.getByTitle('Alternar navegación'));
  });
  it('supports controlled state, fixed and floating variants', async () => {
    const change = vi.fn();
    render(
      <S.SidebarProvider open={true} onOpenChange={change}>
        <S.Sidebar collapsible="none">Fijo</S.Sidebar>
        <S.Sidebar variant="floating" side="right">
          <S.SidebarMenuButton>Acción</S.SidebarMenuButton>
        </S.Sidebar>
        <S.SidebarTrigger />
      </S.SidebarProvider>,
    );
    await userEvent.click(
      document.querySelector<HTMLButtonElement>(
        '[data-slot="sidebar-trigger"]',
      )!,
    );
    expect(change).toHaveBeenCalledWith(false);
    expect(screen.getByText('Fijo')).toBeVisible();
  });
  it('opens the mobile drawer', async () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    render(
      <S.SidebarProvider>
        <S.Sidebar
          id="mobile-sidebar"
          data-test-id="mobile-sidebar"
          className="mobile-sidebar-class"
        >
          <Contents />
        </S.Sidebar>
        <S.SidebarTrigger />
      </S.SidebarProvider>,
    );
    await userEvent.click(
      document.querySelector<HTMLButtonElement>(
        '[data-slot="sidebar-trigger"]',
      )!,
    );
    expect(
      await screen.findByRole('dialog', { name: 'Menú de navegación' }),
    ).toBeVisible();
    const dialog = screen.getByRole('dialog', { name: 'Menú de navegación' });
    expect(dialog).toHaveAttribute('id', 'mobile-sidebar');
    expect(dialog).toHaveAttribute('data-test-id', 'mobile-sidebar');
    expect(dialog).toHaveClass('mobile-sidebar-class');
  });
  it('requires a provider', () => {
    const silent = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<S.SidebarTrigger />)).toThrow(
      'useSidebar must be used within a SidebarProvider.',
    );
    silent.mockRestore();
  });
});
