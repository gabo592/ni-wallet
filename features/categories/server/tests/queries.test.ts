import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getCategories } from '../queries';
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
describe('getCategories', () => {
  beforeEach(() => {
    user.mockResolvedValue({ id: 'owner' });
    eq.mockReturnValue({
      order: () => ({ order: () => ({ range: rows }) }),
    });
  });
  it('returns only owned categories', async () => {
    rows.mockReturnValue({ count: 0, data: [] });
    expect(await getCategories()).toEqual({
      categories: [],
    });
    expect(eq).toHaveBeenCalledWith('user_id', 'owner');
  });
  it('redirects expired sessions', async () => {
    user.mockResolvedValue(null);
    await expect(getCategories()).rejects.toThrow('/auth/login');
  });
  it('never presents partial lists', async () => {
    rows.mockReturnValue({ count: 1, data: [] });
    await expect(getCategories()).rejects.toThrow('Could not load');
  });
  it('fails on database errors instead of displaying an empty list', async () => {
    rows.mockReturnValue({ count: null, data: null });
    await expect(getCategories()).rejects.toThrow('Could not load');
  });
  it('reads all pages in order', async () => {
    rows
      .mockReturnValueOnce({ count: 2, data: [{ id: '1' }] })
      .mockReturnValueOnce({ count: 2, data: [{ id: '2' }] });
    expect((await getCategories()).categories).toHaveLength(2);
    expect(rows).toHaveBeenLastCalledWith(1, 1000);
  });
});
