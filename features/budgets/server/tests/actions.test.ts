import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteBudget, saveBudget } from '../actions';
import { command } from '../../models/tests/fixtures';

const {
  user,
  from,
  insert,
  update,
  remove,
  eq,
  match,
  select,
  maybeSingle,
  refresh,
} = vi.hoisted(() => ({
  user: vi.fn(),
  from: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  eq: vi.fn(),
  match: vi.fn(),
  select: vi.fn(),
  maybeSingle: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: user }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ from }),
}));
vi.mock('next/cache', () => ({ revalidatePath: refresh }));

const key = {
  month: command.month + '-01',
  currency: command.currency,
  category_id: command.categoryId,
};

describe('saveBudget', () => {
  beforeEach(() => {
    user.mockResolvedValue({ id: 'owner' });
    from.mockReturnValue({ insert, update, delete: remove });
    remove.mockReturnValue({ eq });
    update.mockReturnValue({ eq });
    eq.mockReturnValue({ match });
    match.mockReturnValue({ select });
    select.mockReturnValue({ maybeSingle });
  });

  it('validates and checks authentication before accessing the database', async () => {
    expect(await saveBudget({ ...command, limit: '0' })).toMatchObject({
      ok: false,
      errors: { limit: expect.any(Array) },
    });
    user.mockResolvedValueOnce(null);
    expect(await saveBudget(command)).toMatchObject({
      ok: false,
      message: expect.stringContaining('sesión'),
    });
    expect(from).not.toHaveBeenCalled();
  });

  it('inserts exact cents, rejects duplicates and reports provider errors', async () => {
    insert
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { code: '23505' } })
      .mockResolvedValueOnce({ error: { code: '42501' } })
      .mockRejectedValueOnce(Error());
    expect(await saveBudget(command)).toEqual({ ok: true });
    expect(from).toHaveBeenCalledWith('monthly_budgets');
    expect(insert).toHaveBeenCalledWith({ ...key, limit_cents: 50025 });
    expect(refresh).toHaveBeenCalledWith('/budgets');
    expect(await saveBudget(command)).toMatchObject({
      ok: false,
      message: expect.stringContaining('Ya existe'),
    });
    expect(await saveBudget(command)).toMatchObject({ ok: false });
    expect(await saveBudget(command)).toMatchObject({ ok: false });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('updates only the limit on an owned budget and handles disappeared rows', async () => {
    maybeSingle
      .mockResolvedValueOnce({ data: { category_id: command.categoryId } })
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ error: { code: '42501' } });
    const edit = { ...command, mode: 'edit', limit: '0,10' };
    expect(await saveBudget(edit)).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({ limit_cents: 10 });
    expect(eq).toHaveBeenCalledWith('user_id', 'owner');
    expect(match).toHaveBeenCalledWith(key);
    expect(await saveBudget(edit)).toMatchObject({
      ok: false,
      message: expect.stringContaining('no está disponible'),
    });
    expect(await saveBudget(edit)).toMatchObject({ ok: false });
    expect(refresh).toHaveBeenCalledOnce();
  });
});

describe('deleteBudget', () => {
  it('validates identity and restricts deletion to the requested owner and budget key', async () => {
    expect(
      await deleteBudget({ ...command, month: 'incorrect' }),
    ).toMatchObject({ ok: false });
    user.mockResolvedValueOnce(null);
    expect(await deleteBudget(command)).toMatchObject({
      ok: false,
      message: expect.stringContaining('sesión'),
    });
    expect(from).not.toHaveBeenCalled();
    user.mockResolvedValue({ id: 'owner' });
    from.mockReturnValue({ delete: remove });
    remove.mockReturnValue({ eq });
    eq.mockReturnValue({ match });
    match.mockReturnValue({ select });
    select.mockReturnValue({ maybeSingle });
    maybeSingle
      .mockResolvedValueOnce({ data: { category_id: command.categoryId } })
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ error: Error() })
      .mockRejectedValueOnce(Error());
    expect(await deleteBudget(command)).toEqual({ ok: true });
    expect(eq).toHaveBeenCalledWith('user_id', 'owner');
    expect(match).toHaveBeenCalledWith(key);
    expect(await deleteBudget(command)).toMatchObject({
      ok: false,
      message: expect.stringContaining('no está disponible'),
    });
    expect(await deleteBudget(command)).toMatchObject({ ok: false });
    expect(await deleteBudget(command)).toMatchObject({ ok: false });
    expect(refresh).toHaveBeenCalledExactlyOnceWith('/budgets');
  });
});
