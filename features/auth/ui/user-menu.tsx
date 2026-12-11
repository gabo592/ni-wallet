'use client';
import Link from 'next/link';

import {
  ChevronDown,
  LogOut,
  Monitor,
  Moon,
  Sun,
  UserRound,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu';
import { useUserMenu } from '../hooks/use-user-menu';

import type { Viewer } from '../models/types';

export function UserMenu({ viewer }: { viewer: Viewer }) {
  const { onLogout, pending, theme, setTheme } = useUserMenu();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              id="user-menu-trigger"
              data-test-id="user-menu-trigger"
              variant="ghost"
              className="h-11 max-w-64 gap-2 px-2"
              aria-label="Abrir menú de usuario"
              disabled={pending}
            />
          }
        >
          <Avatar>
            <AvatarImage src={viewer.image} alt="" />
            <AvatarFallback>{viewer.initial}</AvatarFallback>
          </Avatar>
          <span className="hidden truncate text-sm sm:block">
            {viewer.name}
          </span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          id="user-menu"
          data-test-id="user-menu"
          align="end"
          className="w-64 max-w-[calc(100vw-2rem)]"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex flex-col gap-1 py-2">
              <span className="truncate text-foreground">{viewer.name}</span>
              <span className="truncate font-normal">{viewer.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              id="user-profile"
              data-test-id="user-profile"
              render={<Link href="/profile" />}
            >
              <UserRound />
              Mi perfil
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger
                id="user-preferences"
                data-test-id="user-preferences"
              >
                <Sun />
                Preferencias de tema
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
                  <DropdownMenuRadioItem
                    id="user-theme-light"
                    data-test-id="user-theme-light"
                    value="light"
                  >
                    <Sun />
                    Claro
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    id="user-theme-dark"
                    data-test-id="user-theme-dark"
                    value="dark"
                  >
                    <Moon />
                    Oscuro
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    id="user-theme-system"
                    data-test-id="user-theme-system"
                    value="system"
                  >
                    <Monitor />
                    Sistema
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              id="logout-submit"
              data-test-id="logout-submit"
              variant="destructive"
              disabled={pending}
              onClick={onLogout}
            >
              <LogOut />
              {pending ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
