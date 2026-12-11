import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipContent,
} from '../tooltip';
describe('Tooltip', () => {
  it('provides accessible supplementary text', async () => {
    render(
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger>Inicio</TooltipTrigger>
          <TooltipContent>Ir al inicio</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    expect(await screen.findByText('Ir al inicio')).toHaveTextContent(
      'Ir al inicio',
    );
  });
});
