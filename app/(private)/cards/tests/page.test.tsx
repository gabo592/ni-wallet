import { describe, it, expect, vi } from 'vitest';
import Page from '../page';
import { lookupRate } from '@/features/transactions/server/actions';
vi.mock('@/features/cards/ui/cards-screen', () => ({ CardsScreen: vi.fn() }));
vi.mock('@/features/transactions/server/actions', () => ({
  lookupRate: vi.fn(),
}));
describe('cards page', () => {
  it('connects the shared historical quote provider', () =>
    expect(Page().props.quote).toBe(lookupRate));
});
