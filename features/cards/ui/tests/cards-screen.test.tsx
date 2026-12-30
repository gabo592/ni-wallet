import { describe, it, expect, vi } from 'vitest';
import { CardsScreen } from '../cards-screen';
const { read } = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('../../server/queries', () => ({ getWorkspace: read }));
vi.mock('../cards-panel', () => ({ CardsPanel: vi.fn() }));
describe('CardsScreen', () => {
  it('requests a quote only when cards exist', async () => {
    const quote = vi.fn().mockResolvedValue('36.6243');
    const child = CardsScreen({ quote }).props.children;
    for (const cards of [[], [{}]]) {
      read.mockResolvedValue({ today: '2025-01-01', cards });
      expect((await child.type(child.props)).props.reference).toBe(
        cards.length ? '36.6243' : null,
      );
    }
    expect(quote).toHaveBeenCalledOnce();
  });
});
