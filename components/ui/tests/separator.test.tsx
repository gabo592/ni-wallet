import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Separator } from '../separator';

describe('Separator', () => {
  it('defaults to horizontal and forwards caller attributes', () => {
    render(<Separator data-testid="separator" className="custom" />);
    expect(screen.getByTestId('separator')).toHaveAttribute(
      'data-orientation',
      'horizontal',
    );
    expect(screen.getByTestId('separator')).toHaveClass('custom');
  });

  it('supports a vertical separator', () => {
    render(<Separator data-testid="separator" orientation="vertical" />);
    expect(screen.getByTestId('separator')).toHaveAttribute(
      'data-orientation',
      'vertical',
    );
  });
});
