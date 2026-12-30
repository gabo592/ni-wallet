import { it, expect, vi, describe } from 'vitest';
import { render, screen } from '@testing-library/react';
import { getWorkspace } from '@/features/cards/server/queries';
import { lookupRate } from '../../server/actions';
import { TransactionsScreen } from '../transactions-screen';
vi.mock('../../server/queries', () => ({
  getHistory: async () => ({ count: 2 }),
}));
vi.mock('@/features/cards/server/queries', () => ({
  getWorkspace: vi.fn().mockResolvedValue({ cards: [] }),
}));
vi.mock('../../server/actions', () => ({ lookupRate: vi.fn() }));
vi.mock('../movements-panel', () => ({
  MovementsPanel: ({ data }: { data: { count: number } }) => (
    <p>{data.count}</p>
  ),
}));
describe('TransactionsScreen', () => {
  it('loads the rate for active cards and forwards form data without ledger rows', async () => {
    const data = {
      cards: [{ deleted_at: null }],
      today: '2027-01-07',
      operations: [{ id: 'purchase' }],
    };
    vi.mocked(getWorkspace).mockResolvedValueOnce(
      data as Awaited<ReturnType<typeof getWorkspace>>,
    );
    vi.mocked(lookupRate).mockResolvedValueOnce('36.5');
    const boundary = TransactionsScreen({ params: Promise.resolve({}) }).props
      .children;
    const panel = await boundary.props.children.type(
      boundary.props.children.props,
    );
    expect(lookupRate).toHaveBeenCalledWith(data.today);
    expect(panel.props.cardActions.props).toMatchObject({
      data: { ...data, operations: [] },
      reference: '36.5',
    });
  });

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
