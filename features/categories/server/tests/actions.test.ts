import { describe, it, expect, vi, beforeEach } from 'vitest';
import { saveCategory } from '../actions';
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
const category = {
  id: '30000000-0000-4000-8000-000000000003',
  name: 'Caja',
  kind: 'expense',
  icon: 'tag',
  color: 'green',

  archived: false,
} as const;
const create = { ...category, action: 'create' } as const;
describe('saveCategory', () => {
  beforeEach(() => {
    user.mockResolvedValue({ id: 'owner' });
    insert.mockResolvedValue({ error: null });
    update.mockReturnValue({ eq });
    eq.mockReturnValue({ eq, select: () => ({ single }) });
    single.mockResolvedValue({ error: null });
  });
  it('inserts only validated fields', async () => {
    expect(await saveCategory(create)).toEqual({ ok: true });
    expect(insert).toHaveBeenCalledWith({
      id: category.id,
      name: 'Caja',
      kind: 'expense',
      icon: 'tag',
      color: 'green',
    });
    expect(revalidatePath).toHaveBeenCalledWith('/categories');
  });
  it('scopes changes to owner and category', async () => {
    expect(
      await saveCategory({
        action: 'archive',
        id: category.id,
        archived: true,
      }),
    ).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({ archived: true });
    expect(eq.mock.calls).toEqual([
      ['user_id', 'owner'],
      ['id', category.id],
    ]);
  });
  it('rejects invalid data before writing', async () => {
    expect(await saveCategory({ ...create, name: ' ' })).toMatchObject({
      ok: false,
      errors: { name: expect.any(Array) },
    });
    expect(insert).not.toHaveBeenCalled();
  });
  it('handles duplicates and malformed commands', async () => {
    insert.mockResolvedValue({ error: { code: '23505' } });
    expect(await saveCategory(create)).toMatchObject({
      ok: false,
      errors: { name: [expect.stringContaining('existe')] },
    });
    expect(await saveCategory({ ...create, id: 'bad' })).toMatchObject({
      ok: false,
      errors: {},
    });
  });
  it('handles missing sessions and unexpected failures', async () => {
    user.mockResolvedValueOnce(null).mockRejectedValueOnce(Error('private'));
    expect(await saveCategory(create)).toMatchObject({
      ok: false,
      message: expect.stringContaining('sesión'),
    });
    expect(JSON.stringify(await saveCategory(create))).not.toContain('private');
    expect(insert).not.toHaveBeenCalled();
  });
  it('fails safely on failed inserts or inaccessible updates', async () => {
    insert.mockResolvedValue({ error: {} });
    single.mockResolvedValue({ error: {} });
    expect((await saveCategory(create)).ok).toBe(false);
    expect((await saveCategory({ ...category, action: 'edit' })).ok).toBe(
      false,
    );
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
