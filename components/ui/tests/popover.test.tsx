import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '../popover';

describe('Popover', () => {
  it('opens an accessible panel and dismisses it with Escape', async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Abrir</PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Calendario</PopoverTitle>
            <PopoverDescription>Selecciona una fecha.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>,
    );
    await user.click(screen.getByRole('button', { name: 'Abrir' }));
    const panel = await screen.findByRole('dialog', { name: 'Calendario' });
    expect(panel).toHaveAccessibleDescription('Selecciona una fecha.');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
