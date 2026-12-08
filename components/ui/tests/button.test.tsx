import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button';

describe('button', () => {
  it('supports keyboard access and runs its action', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Guardar</Button>);
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Guardar' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('respects disabled state and supports variant and size customization', async () => {
    const onClick = vi.fn();
    render(
      <Button
        disabled
        onClick={onClick}
        variant="outline"
        size="sm"
        className="custom"
      >
        Guardar
      </Button>,
    );
    const button = screen.getByRole('button');
    await userEvent.click(button);
    expect(button).toBeDisabled();
    expect(button).toHaveClass('custom', 'border-border', 'h-7');
    expect(onClick).not.toHaveBeenCalled();
  });
});
