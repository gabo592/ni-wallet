import { describe, expect, it, vi } from 'vitest';
import { getCurrentUser } from '@/lib/auth/session';
import { getBudgets } from '../queries';
import { data } from '../../models/tests/fixtures';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ rpc }),
}));

describe('getBudgets', () => {
  it('redirects unauthenticated requests before querying', async () => {
    vi.mocked(getCurrentUser).mockResolvedValueOnce(null);
    await expect(getBudgets(undefined)).rejects.toMatchObject({
      digest: expect.stringContaining('/auth/login'),
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('requests the selected month or lets the database resolve the profile month', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'owner' } as NonNullable<
      Awaited<ReturnType<typeof getCurrentUser>>
    >);
    rpc.mockResolvedValue({ data, error: null });
    expect(await getBudgets('2025-01')).toEqual(data);
    expect(rpc).toHaveBeenLastCalledWith('budget_month', {
      p_month: '2025-01-01',
    });
    expect(await getBudgets(['2025-01', '2025-02'])).toEqual(data);
    expect(rpc).toHaveBeenLastCalledWith('budget_month', {});
    rpc.mockResolvedValueOnce({ data: null, error: new Error('provider') });
    await expect(getBudgets(undefined)).rejects.toThrow(
      'Could not load monthly budgets',
    );
    rpc.mockResolvedValueOnce({ data: null });
    await expect(getBudgets(undefined)).rejects.toThrow();
  });
});
