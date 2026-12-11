import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
} from '../input-group';
describe('InputGroup', () => {
  it('focuses the input when an addon is clicked', async () => {
    const user = userEvent.setup();
    render(
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>@</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Correo" />
      </InputGroup>,
    );
    await user.click(screen.getByText('@'));
    expect(screen.getByRole('textbox')).toHaveFocus();
  });
  it('does not move focus away from addon buttons', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <InputGroup>
        <InputGroupInput aria-label="Buscar" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton onClick={onClick}>Buscar</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>,
    );
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole('button')).toHaveFocus();
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    expect(screen.getByRole('button')).toHaveAttribute('data-size', 'xs');
  });
  it('focuses a textarea when its addon is clicked', async () => {
    render(
      <InputGroup>
        <InputGroupAddon>Notas</InputGroupAddon>
        <InputGroupTextarea aria-label="Notas" />
      </InputGroup>,
    );
    await userEvent.click(screen.getByText('Notas'));
    expect(screen.getByRole('textbox', { name: 'Notas' })).toHaveFocus();
  });
  it('handles addon clicks when there is no input', async () => {
    const user = userEvent.setup();
    render(<InputGroupAddon>Sin entrada</InputGroupAddon>);
    await user.click(screen.getByText('Sin entrada'));
    expect(screen.getByText('Sin entrada')).toBeVisible();
  });
  it('supports textareas and custom button variants', async () => {
    const user = userEvent.setup();
    render(
      <InputGroup>
        <InputGroupTextarea aria-label="Notas" />
        <InputGroupAddon align="block-end">
          <InputGroupButton type="submit" variant="outline" size="sm">
            Enviar
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>,
    );
    await user.type(screen.getByRole('textbox'), 'Nota');
    expect(screen.getByRole('textbox')).toHaveValue('Nota');
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('button')).toHaveAttribute('data-size', 'sm');
  });
});
