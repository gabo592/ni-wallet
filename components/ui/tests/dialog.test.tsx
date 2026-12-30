import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../dialog';

describe('Dialog', () => {
  it('opens an accessible dialog and closes through its default control', async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Abrir</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tarjeta</DialogTitle>
            <DialogDescription>Detalles de la tarjeta</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByRole('button', { name: 'Abrir' }));
    const dialog = await screen.findByRole('dialog', { name: 'Tarjeta' });
    expect(dialog).toHaveAccessibleDescription('Detalles de la tarjeta');
    await user.click(within(dialog).getByRole('button'));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it('supports footer close controls without a close icon', async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen>
        <DialogContent showCloseButton={false}>
          <DialogTitle>Tarjeta</DialogTitle>
          <DialogDescription>Detalles de la tarjeta</DialogDescription>
          <DialogFooter showCloseButton>
            <DialogClose>Listo</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getAllByRole('button')).toHaveLength(2);
    await user.click(within(dialog).getByRole('button', { name: 'Listo' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });
});
