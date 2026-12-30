import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../tabs';

describe('Tabs', () => {
  it('shows the active panel and supports keyboard navigation', async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="all">
        <TabsList aria-label="Tipo de movimiento">
          <TabsTrigger value="all">Todos</TabsTrigger>
          <TabsTrigger value="income">Ingresos</TabsTrigger>
        </TabsList>
        <TabsContent value="all">Todos los movimientos</TabsContent>
        <TabsContent value="income">Solo ingresos</TabsContent>
      </Tabs>,
    );
    const list = screen.getByRole('tablist', { name: 'Tipo de movimiento' });
    expect(list).toHaveAttribute('data-variant', 'default');
    await user.tab();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(
      screen.getByRole('tabpanel', { name: 'Ingresos' }),
    ).toHaveTextContent('Solo ingresos');
    expect(screen.queryByText('Todos los movimientos')).toBeNull();
  });
});
