'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { AppSidebar } from './app-sidebar';
import { sidebarItems } from './sidebar-items';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';

interface AppShellProps {
  children: ReactNode;
  userMenu: ReactNode;
}

export function AppShell({ children, userMenu }: AppShellProps) {
  const pathname = usePathname();

  const title =
    pathname === '/profile'
      ? 'Mi perfil'
      : (sidebarItems.find((item) => item.href === pathname)?.text ??
        'Mi espacio');

  return (
    <TooltipProvider>
      <SidebarProvider className="min-h-(--app-height)">
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <header
            id="app-header"
            data-test-id="app-header"
            className="flex h-16 shrink-0 items-center gap-3 border-b px-4 sm:px-6"
          >
            <SidebarTrigger
              id="sidebar-toggle"
              data-test-id="sidebar-toggle"
              aria-label="Alternar navegación"
            />
            <Separator orientation="vertical" className="h-5" />
            <span
              id="app-header-title"
              data-test-id="app-header-title"
              className="text-sm font-medium"
            >
              {title}
            </span>
            <div className="ml-auto min-w-0">{userMenu}</div>
          </header>
          <div
            id="app-main"
            data-test-id="app-main"
            className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8"
          >
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
