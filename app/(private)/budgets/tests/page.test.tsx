import { describe, expect, it, vi } from 'vitest';
import { BudgetsScreen } from '@/features/budgets/ui/budgets-screen';
import Page, { metadata } from '../page';

vi.mock('@/features/budgets/ui/budgets-screen', () => ({
  BudgetsScreen: vi.fn(),
}));

describe('BudgetsPage', () => {
  it('renders the private budgets screen for the requested month', () => {
    const searchParams = Promise.resolve({ month: '2025-01' });
    const page = Page({ searchParams });
    expect(page.type).toBe(BudgetsScreen);
    expect(page.props.params).toBe(searchParams);
    expect(metadata.title).toBe('Presupuestos');
  });
});
