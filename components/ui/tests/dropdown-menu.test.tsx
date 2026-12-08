import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from '../dropdown-menu';

describe('dropdown-menu', () => {
  it('opens with the keyboard and runs actions while ignoring disabled items', async () => {
    const choose = vi.fn();
    const blocked = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Acciones</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuLabel inset>Cuenta</DropdownMenuLabel>
            <DropdownMenuItem onClick={choose}>
              Editar<DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem disabled onClick={blocked}>
              Bloqueado
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" inset>
              Eliminar
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{Enter}');
    const disabled = await screen.findByRole('menuitem', { name: 'Bloqueado' });
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('separator')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toHaveAttribute(
      'data-variant',
      'destructive',
    );
    await user.click(disabled);
    expect(blocked).not.toHaveBeenCalled();
    await user.click(screen.getByRole('menuitem', { name: /Editar/ }));
    expect(choose).toHaveBeenCalledOnce();
  });

  function SelectionMenu() {
    const [checked, setChecked] = useState(false);
    const [currency, setCurrency] = useState('nio');
    return (
      <DropdownMenu>
        <DropdownMenuTrigger>Preferencias</DropdownMenuTrigger>
        <DropdownMenuPortal>
          <span data-testid="portal">Portal</span>
        </DropdownMenuPortal>
        <DropdownMenuContent align="end" sideOffset={8}>
          <DropdownMenuCheckboxItem
            checked={checked}
            onCheckedChange={setChecked}
            closeOnClick={false}
          >
            Mostrar saldos
          </DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value={currency} onValueChange={setCurrency}>
            <DropdownMenuRadioItem value="nio">Córdoba</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="usd" closeOnClick={false}>
              Dólar
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger inset>Más opciones</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Exportar</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Ayuda</DropdownMenuSubTrigger>
            <DropdownMenuSubContent
              align="end"
              alignOffset={2}
              side="left"
              sideOffset={5}
            >
              <DropdownMenuItem>Soporte</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  it('updates checkbox and radio selections and opens submenus', async () => {
    const user = userEvent.setup();
    render(<SelectionMenu />);
    await user.click(screen.getByRole('button', { name: 'Preferencias' }));
    expect(await screen.findByTestId('portal')).toBeInTheDocument();
    const checkbox = await screen.findByRole('menuitemcheckbox', {
      name: 'Mostrar saldos',
    });
    expect(checkbox).toHaveAttribute('aria-checked', 'false');
    await user.click(checkbox);
    expect(checkbox).toHaveAttribute('aria-checked', 'true');
    const usd = screen.getByRole('menuitemradio', { name: 'Dólar' });
    await user.click(usd);
    expect(usd).toHaveAttribute('aria-checked', 'true');
    await user.hover(screen.getByRole('menuitem', { name: 'Más opciones' }));
    expect(
      await screen.findByRole('menuitem', { name: 'Exportar' }),
    ).toBeVisible();
    await user.hover(screen.getByRole('menuitem', { name: 'Ayuda' }));
    expect(
      await screen.findByRole('menuitem', { name: 'Soporte' }),
    ).toBeVisible();
  });
});
