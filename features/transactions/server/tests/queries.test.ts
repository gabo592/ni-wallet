import { describe, it, expect, vi } from 'vitest';
import { getHistory } from '../queries';
import { data } from '../../models/tests/fixtures';
const { user, single, rpc } = vi.hoisted(() => ({
  user: vi.fn(),
  single: vi.fn(),
  rpc: vi.fn(),
}));
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: user }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw Error(path);
  },
}));
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    rpc,
    from: () => ({ select: () => ({ eq: () => ({ single }) }) }),
  }),
}));
describe('transaction queries', () => {
  it('verifies identity, requires timezone and parses the scoped RPC response', async () => {
    user.mockResolvedValueOnce(null).mockResolvedValue({ id: 'owner' });
    await expect(getHistory({})).rejects.toThrow('/auth/login');
    single
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValue({ data: { timezone: 'America/Managua' } });
    await expect(getHistory({})).rejects.toThrow('timezone');
    rpc.mockResolvedValueOnce({ data: null }).mockResolvedValue({ data });
    await expect(getHistory({})).rejects.toThrow();
    expect((await getHistory({ page: '2' })).filters.offset).toBe(25);
  });
});
