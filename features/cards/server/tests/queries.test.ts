import { describe, it, expect, vi } from 'vitest';
import { getWorkspace } from '../queries';
const { user, rpc } = vi.hoisted(() => ({ user: vi.fn(), rpc: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: user }));
vi.mock('@/lib/supabase/server', () => ({ createClient: () => ({ rpc }) }));
vi.mock('next/navigation', () => ({
  redirect: (p: string) => {
    throw Error(p);
  },
}));
describe('getWorkspace', () => {
  it('requires identity and validates the response', async () => {
    user.mockResolvedValueOnce(null).mockResolvedValue({ id: 'owner' });
    await expect(getWorkspace()).rejects.toThrow('/auth/login');
    rpc.mockResolvedValueOnce({ error: {} }).mockResolvedValue({
      data: {
        today: '2025-01-01',
        cards: [],
        accounts: [],
        categories: [],
        operations: [],
      },
    });
    await expect(getWorkspace()).rejects.toThrow('Could not load');
    expect((await getWorkspace()).cards).toEqual([]);
  });
});
