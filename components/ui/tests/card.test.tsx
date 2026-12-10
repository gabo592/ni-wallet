import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
} from '../card';
describe('Card', () => {
  it('composes a card with accessible content, actions and footer', () => {
    render(
      <Card data-testid="card">
        <CardHeader>
          <CardTitle>Cuenta</CardTitle>
          <CardDescription>Descripción</CardDescription>
          <CardAction>
            <button>Editar</button>
          </CardAction>
        </CardHeader>
        <CardContent>Saldo</CardContent>
        <CardFooter>Actualizado</CardFooter>
      </Card>,
    );
    expect(screen.getByTestId('card')).toHaveAttribute('data-size', 'default');
    expect(screen.getByText('Cuenta')).toBeVisible();
    expect(screen.getByText('Descripción')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Editar' })).toBeVisible();
    expect(screen.getByText('Saldo')).toBeVisible();
    expect(screen.getByText('Actualizado')).toBeVisible();
  });
  it('accepts compact size and caller attributes', () => {
    render(
      <Card
        size="sm"
        data-testid="card"
        aria-label="Resumen"
        className="custom"
      />,
    );
    expect(screen.getByTestId('card')).toHaveAttribute('data-size', 'sm');
    expect(screen.getByTestId('card')).toHaveAttribute('aria-label', 'Resumen');
    expect(screen.getByTestId('card')).toHaveClass('custom');
  });
});
