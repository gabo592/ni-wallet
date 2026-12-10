import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Textarea } from '../textarea';
describe('Textarea', () => {
  it('accepts input and forwards accessible properties', async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Notas" className="custom" />);
    await user.type(screen.getByRole('textbox'), 'Una nota');
    expect(screen.getByRole('textbox')).toHaveValue('Una nota');
    expect(screen.getByRole('textbox')).toHaveClass('custom');
  });
  it('respects disabled state', () => {
    render(<Textarea aria-label="Notas" disabled />);
    expect(screen.getByRole('textbox')).toBeDisabled();
  });
});
