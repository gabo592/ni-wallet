import { it, expect, vi, describe } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TransactionsScreen } from '../transactions-screen';
vi.mock('../../server/queries', () => ({
  getHistory: async () => ({ count: 2 }),
}));
vi.mock('../movements-panel', () => ({
  MovementsPanel: ({ data }: { data: { count: number } }) => (
    <p>{data.count}</p>
  ),
}));
describe('TransactionsScreen', () => {
  it('streams a panel behind a loading state', async () => {
    const boundary = TransactionsScreen({ params: Promise.resolve({}) }).props
      .children;
    render(boundary.props.fallback);
    expect(screen.getByRole('status')).toHaveAccessibleName(
      'Cargando movimientos',
    );
    render(await boundary.props.children.type(boundary.props.children.props));
    expect(screen.getByText('2')).toBeVisible();
  });
});
