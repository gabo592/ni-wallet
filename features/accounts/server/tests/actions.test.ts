import { describe, it, expect, vi, beforeEach } from 'vitest';
import { saveAccount } from '../actions';
const { user, insert, update, eq, single, revalidatePath } = vi.hoisted(() => ({
  user: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  single: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: user }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({ from: () => ({ insert, update }) }),
}));
vi.mock('next/cache', () => ({ revalidatePath }));
const account = {
  id: '30000000-0000-4000-8000-000000000003',
  name: 'Caja',
  kind: 'cash',
  icon: 'wallet',
  color: 'green',
  currency: 'NIO',
  opening_cents: 10,
  archived: false,
} as const;
const create = { ...account, action: 'create', amount: '0.10' } as const;
describe('saveAccount', () => {
  beforeEach(() => {
    user.mockResolvedValue({ id: 'owner' });
    insert.mockResolvedValue({ error: null });
    update.mockReturnValue({ eq });
    eq.mockReturnValue({ eq, select: () => ({ single }) });
    single.mockResolvedValue({ error: null });
  });
  it('inserts only validated fields and integer cents', async () => {
    expect(await saveAccount(create)).toEqual({ ok: true });
    expect(insert).toHaveBeenCalledWith({
      id: account.id,
      name: 'Caja',
      kind: 'cash',
      icon: 'wallet',
      color: 'green',
      currency: 'NIO',
      opening_cents: 10,
    });
    expect(revalidatePath).toHaveBeenCalledWith('/accounts');
  });
  it('scopes changes to owner and account', async () => {
    expect(
      await saveAccount({ action: 'archive', id: account.id, archived: true }),
    ).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({ archived: true });
    expect(eq.mock.calls).toEqual([
      ['user_id', 'owner'],
      ['id', account.id],
    ]);
  });
  it('rejects invalid data before writing', async () => {
    expect(await saveAccount({ ...create, amount: '-1' })).toMatchObject({
      ok: false,
      errors: { amount: expect.any(Array) },
    });
    expect(insert).not.toHaveBeenCalled();
  });
  it('handles missing sessions and unexpected failures', async () => {
    user.mockResolvedValueOnce(null).mockRejectedValueOnce(Error('private'));
    expect(await saveAccount(create)).toMatchObject({
      ok: false,
      message: expect.stringContaining('sesión'),
    });
    expect(JSON.stringify(await saveAccount(create))).not.toContain('private');
    expect(insert).not.toHaveBeenCalled();
  });
  it('fails safely on failed inserts or inaccessible updates', async () => {
    insert.mockResolvedValue({ error: {} });
    single.mockResolvedValue({ error: {} });
    expect((await saveAccount(create)).ok).toBe(false);
    expect((await saveAccount({ ...account, action: 'edit' })).ok).toBe(false);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
