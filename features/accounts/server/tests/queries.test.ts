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
const account = {
  id: '30000000-0000-4000-8000-000000000001',
  name: 'Cash',
  kind: 'cash',
  color: 'green',
  icon: 'wallet',
  currency: 'NIO',
  archived: false,
  balance_cents: '9007199254740993',
};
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
  it.each([...Object.keys(account)])(
    'rejects a null %s without partial totals',
    async (key) => {
      rows.mockReturnValue({
        count: 2,
        data: [account, { ...account, [key]: null }],
      });
      await expect(getAccounts()).rejects.toThrow(
        'Invalid account balance data',
      );
    },
  );
  it('reads all pages before computing totals', async () => {
    const second = { ...account, id: crypto.randomUUID(), balance_cents: '0' };
    rows
      .mockReturnValueOnce({
        count: 2,
        data: [account],
      })
      .mockReturnValueOnce({
        count: 2,
        data: [second],
      });
    expect((await getAccounts()).accounts).toEqual([account, second]);
    expect(rows).toHaveBeenLastCalledWith(1, 1000);
  });
});
