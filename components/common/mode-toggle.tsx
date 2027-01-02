'use client';

import { Moon, Sun } from 'lucide-react';
import { useModeToggle } from './hooks/use-mode-toggle';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ComponentProps } from 'react';

interface ModeToggleProps {
  className?: ComponentProps<typeof Button>['className'];
}

export function ModeToggle({ className }: ModeToggleProps) {
  const { selectLight, selectDark, selectSystem } = useModeToggle();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            id="theme-toggle"
            data-test-id="theme-toggle"
            variant="outline"
            size="icon"
            className={className}
          >
            <Sun className="h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
            <Moon className="absolute h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
            <span className="sr-only">Cambiar tema</span>
          </Button>
        }
      />
      <DropdownMenuContent
        id="theme-menu"
        data-test-id="theme-menu"
        align="end"
      >
        <DropdownMenuItem
          id="theme-light"
          data-test-id="theme-light"
          onClick={selectLight}
        >
          Claro
        </DropdownMenuItem>
        <DropdownMenuItem
          id="theme-dark"
          data-test-id="theme-dark"
          onClick={selectDark}
        >
          Oscuro
        </DropdownMenuItem>
        <DropdownMenuItem
          id="theme-system"
          data-test-id="theme-system"
          onClick={selectSystem}
        >
          Sistema
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
