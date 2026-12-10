import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Input } from '../input';

describe('Input', () => {
  it('accepts typed input and notifies change and blur handlers', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onBlur = vi.fn();
    render(
      <Input
        id="email"
        data-testid="email"
        type="email"
        aria-label="Correo"
        className="custom"
        onChange={onChange}
        onBlur={onBlur}
      />,
    );
    await user.type(screen.getByTestId('email'), 'ana@example.com');
    await user.tab();
    expect(screen.getByTestId('email')).toHaveValue('ana@example.com');
    expect(screen.getByTestId('email')).toHaveAttribute('type', 'email');
    expect(screen.getByTestId('email')).toHaveClass('custom');
    expect(onChange).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalledOnce();
  });

  it('preserves disabled and invalid states with an accessible description', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Input
          data-testid="input"
          disabled
          aria-invalid
          aria-describedby="error"
          defaultValue="Original"
        />
        <p id="error">Dato inválido</p>
      </>,
    );
    await user.type(screen.getByTestId('input'), 'Nuevo');
    expect(screen.getByTestId('input')).toBeDisabled();
    expect(screen.getByTestId('input')).toHaveValue('Original');
    expect(screen.getByTestId('input')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('input')).toHaveAccessibleDescription(
      'Dato inválido',
    );
  });
});
