import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Label } from '../label';

describe('Label', () => {
  it('labels its associated input and moves focus when clicked', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Label data-testid="label" htmlFor="name" className="custom">
          Nombre
        </Label>
        <input id="name" data-testid="input" />
      </>,
    );
    expect(screen.getByTestId('input')).toHaveAccessibleName('Nombre');
    expect(screen.getByTestId('label')).toHaveClass('custom');
    await user.click(screen.getByTestId('label'));
    expect(screen.getByTestId('input')).toHaveFocus();
  });
});
