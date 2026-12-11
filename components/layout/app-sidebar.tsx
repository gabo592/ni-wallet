'use client';

import Link from 'next/link';
import { useAppSidebar } from './hooks/use-app-sidebar';
import { AppLogo } from '@/components/common/app-logo';
import { sidebarItems } from './sidebar-items';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  SidebarFooter,
} from '@/components/ui/sidebar';

export function AppSidebar() {
  const { isActive, closeMobile } = useAppSidebar();

  return (
    <Sidebar id="app-sidebar" data-test-id="app-sidebar" collapsible="icon">
      <SidebarHeader className="relative h-16 justify-center border-b pr-12 pl-3 group-data-[collapsible=icon]:px-2 md:pr-3">
        <SidebarTrigger
          id="sidebar-close"
          data-test-id="sidebar-close"
          aria-label="Cerrar navegación"
          className="absolute top-5 right-3 md:hidden"
        />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="group-data-[collapsible=icon]:p-0!"
              render={
                <Link
                  id="sidebar-brand"
                  data-test-id="sidebar-brand"
                  href="/"
                  aria-label="Ni Wallet, inicio"
                  onClick={closeMobile}
                />
              }
            >
              <span className="flex size-8 shrink-0 items-center justify-center">
                <AppLogo width={24} height={24} />
              </span>
              <span className="font-semibold group-data-[collapsible=icon]:hidden">
                Ni Wallet
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Mi espacio</SidebarGroupLabel>
          <SidebarGroupContent>
            <nav
              id="sidebar-navigation"
              data-test-id="sidebar-navigation"
              aria-label="Navegación principal"
            >
              <SidebarMenu>
                {sidebarItems.map(({ id, icon: Icon, text, href }) => (
                  <SidebarMenuItem key={id}>
                    <SidebarMenuButton
                      id={`nav-${id}`}
                      data-test-id={`nav-${id}`}
                      isActive={isActive(href)}
                      tooltip={text}
                      render={
                        <Link
                          href={href}
                          aria-current={isActive(href) ? 'page' : undefined}
                          onClick={closeMobile}
                        />
                      }
                    >
                      <Icon />
                      <span>{text}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-4 group-data-[collapsible=icon]:hidden">
        <p className="text-xs text-muted-foreground">
          Tu espacio para cuidar tus finanzas.
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
