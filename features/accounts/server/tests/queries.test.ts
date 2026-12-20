import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getAccounts } from '../queries';
const { user, eq, rows } = vi.hoisted(() => ({
  user: vi.fn(),
  eq: vi.fn(),
  rows: vi.fn(),
}));
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: user }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({ from: () => ({ select: () => ({ eq }) }) }),
}));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw Error(path);
  },
}));
describe('getAccounts', () => {
  beforeEach(() => {
    user.mockResolvedValue({ id: 'owner' });
    eq.mockReturnValue({
      single: () => ({ data: { default_currency: 'USD' } }),
      order: () => ({ order: () => ({ range: rows }) }),
    });
  });
  it('returns the preferred currency and only owned accounts', async () => {
    rows.mockReturnValue({ count: 0, data: [] });
    expect(await getAccounts()).toEqual({
      defaultCurrency: 'USD',
      accounts: [],
    });
    expect(eq).toHaveBeenCalledWith('user_id', 'owner');
  });
  it('redirects expired sessions', async () => {
    user.mockResolvedValue(null);
    await expect(getAccounts()).rejects.toThrow('/auth/login');
  });
  it('never presents incomplete totals', async () => {
    rows.mockReturnValue({ count: 1, data: [] });
    await expect(getAccounts()).rejects.toThrow('Could not load');
  });
  it('fails on database errors instead of displaying zero balances', async () => {
    rows.mockReturnValue({ count: null, data: null });
    await expect(getAccounts()).rejects.toThrow('Could not load');
  });
  it('reads all pages before computing totals', async () => {
    rows
      .mockReturnValueOnce({
        count: 2,
        data: [{ balance_cents: '100', id: '1' }],
      })
      .mockReturnValueOnce({
        count: 2,
        data: [{ balance_cents: '100', id: '2' }],
      });
    expect((await getAccounts()).accounts).toHaveLength(2);
    expect(rows).toHaveBeenLastCalledWith(1, 1000);
  });
});
