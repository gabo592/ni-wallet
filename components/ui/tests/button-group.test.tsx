import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from '../button';
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from '../button-group';

describe('ButtonGroup', () => {
  it('groups related controls with a default vertical separator', () => {
    render(
      <ButtonGroup aria-label="Acciones">
        <Button>Registrar</Button>
        <ButtonGroupSeparator />
        <Button>Más acciones</Button>
      </ButtonGroup>,
    );
    const group = within(screen.getByRole('group', { name: 'Acciones' }));
    expect(group.getAllByRole('button')).toHaveLength(2);
    expect(group.getByRole('separator')).toHaveAttribute(
      'aria-orientation',
      'vertical',
    );
  });

  it('supports a vertical layout with semantic text and a horizontal separator', () => {
    render(
      <ButtonGroup orientation="vertical" className="custom">
        <ButtonGroupText render={<span />}>Operaciones</ButtonGroupText>
        <ButtonGroupSeparator orientation="horizontal" />
        <Button>Registrar</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole('group')).toHaveClass('custom', 'flex-col');
    expect(screen.getByText('Operaciones').tagName).toBe('SPAN');
    expect(screen.getByRole('separator')).not.toHaveAttribute(
      'aria-orientation',
      'vertical',
    );
  });
});
