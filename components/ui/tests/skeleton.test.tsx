import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from '../skeleton';
describe('Skeleton', () => {
  it('forwards styling and attributes', () => {
    const { container } = render(
      <Skeleton className="h-8" aria-label="Cargando" />,
    );
    expect(container.firstChild).toHaveClass('h-8', 'animate-pulse');
  });
});
