import { render, screen } from '@testing-library/react';
import { it, describe, expect, vi } from 'vitest';
import TransactionsPage, { metadata } from '../page';
vi.mock('@/features/transactions/ui/transactions-screen', () => ({
  TransactionsScreen: () => <h1>Movimientos</h1>,
}));
describe('TransactionsPage', () => {
  it('renders the transactions screen', () => {
    render(
      <TransactionsPage
        params={Promise.resolve({})}
        searchParams={Promise.resolve({})}
      />,
    );
    expect(screen.getByRole('heading')).toHaveTextContent(
      String(metadata.title),
    );
  });
});
