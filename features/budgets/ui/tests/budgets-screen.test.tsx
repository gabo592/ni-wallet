import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BudgetsScreen } from '../budgets-screen';
import { getBudgets } from '../../server/queries';
import { data } from '../../models/tests/fixtures';

vi.mock('../../server/queries', () => ({ getBudgets: vi.fn() }));
vi.mock('../budgets-panel', () => ({ BudgetsPanel: vi.fn() }));

describe('BudgetsScreen', () => {
  it('streams an authenticated, month-keyed panel behind a loading state', async () => {
    vi.mocked(getBudgets).mockResolvedValue(data);
    const boundary = BudgetsScreen({
      params: Promise.resolve({ month: data.month }),
    });
    render(boundary.props.fallback);
    expect(screen.getByRole('status')).toHaveAccessibleName(
      'Cargando presupuestos',
    );
    const view = await boundary.props.children.type(
      boundary.props.children.props,
    );
    expect(getBudgets).toHaveBeenCalledWith(data.month);
    expect(view.props.data).toEqual(data);
    expect(view.key).toBe(data.month);
  });
});
