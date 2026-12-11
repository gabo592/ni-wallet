import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetClose,
} from '../sheet';
describe('Sheet', () => {
  it('opens an accessible dialog and closes from its footer', async () => {
    const user = userEvent.setup();
    render(
      <Sheet>
        <SheetTrigger>Abrir</SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Perfil</SheetTitle>
            <SheetDescription>Tu cuenta</SheetDescription>
          </SheetHeader>
          <SheetFooter>
            <SheetClose>Listo</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>,
    );
    await user.click(screen.getByRole('button', { name: 'Abrir' }));
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Perfil');
    await user.click(screen.getByRole('button', { name: 'Listo' }));
  });
  it('supports a sheet without a default close button', () => {
    render(
      <Sheet open>
        <SheetContent side="left" showCloseButton={false}>
          <SheetTitle>Navegación</SheetTitle>
          <SheetDescription>Menú</SheetDescription>
        </SheetContent>
      </Sheet>,
    );
    expect(
      screen.queryByRole('button', { name: 'Cerrar' }),
    ).not.toBeInTheDocument();
  });
});
