import { it, expect, vi, describe, beforeEach } from 'vitest';
import { draft } from '../../models/tests/fixtures';
import { saveMovement, lookupRate } from '../actions';
const { user, rpc, read, fetchRate, store, revalidate } = vi.hoisted(() => ({
  user: vi.fn(),
  rpc: vi.fn(),
  read: vi.fn(),
  fetchRate: vi.fn(),
  store: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidatePath: revalidate }));
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: user }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    rpc,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: read }) }) }),
  }),
}));
vi.mock('../bcn', () => ({
  fetchOfficialRate: fetchRate,
  storeOfficialRate: store,
}));
beforeEach(() => {
  user.mockResolvedValue({ id: 'me' });
  rpc.mockResolvedValue({ error: null });
});
describe('lookupRate', () => {
  it('checks dates, identity and cache before the network', async () => {
    for (const d of ['invalid', '2011-01-01', '2999-01-01'])
      expect(await lookupRate(d)).toBeNull();
    user.mockResolvedValueOnce(null);
    expect(await lookupRate(draft.date)).toBeNull();
    expect(read).not.toHaveBeenCalled();
    read
      .mockResolvedValueOnce({ data: { rate_text: '36.5' } })
      .mockResolvedValue({ data: null });
    expect(await lookupRate(draft.date)).toBe('36.5');
    expect(fetchRate).not.toHaveBeenCalled();
    store.mockRejectedValueOnce(Error());
    fetchRate.mockResolvedValueOnce('36.6243').mockRejectedValueOnce(Error());
    expect(await lookupRate(draft.date)).toBe('36.6243');
    expect(await lookupRate(draft.date)).toBeNull();
  });
});
describe('saveMovement', () => {
  it('validates before mutating and handles missing identity', async () => {
    expect(await saveMovement({ ...draft, original: '0' })).toMatchObject({
      ok: false,
      errors: { original: expect.any(Array) },
    });
    user.mockResolvedValueOnce(null);
    expect((await saveMovement(draft)).ok).toBe(false);
    expect(
      (await saveMovement({ ...draft, currency: 'USD', rate: '36' })).ok,
    ).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
  it('submits exact amounts and invalidates both views', async () => {
    expect(await saveMovement(draft)).toEqual({ ok: true });
    expect(rpc.mock.calls[0][1].p_data).toMatchObject({
      original: 1000,
      applied: 1000,
      rate: null,
      source: null,
    });
    expect(revalidate.mock.calls).toEqual([
      ['/transactions'],
      ['/accounts'],
      ['/budgets'],
    ]);
    await saveMovement({
      ...draft,
      currency: 'USD',
      rate: '36.6243',
      reference: '36.6243',
    });
    expect(rpc.mock.calls[1][1].p_data).toMatchObject({
      applied: 36624,
      rate: '36.6243',
    });
    await saveMovement({
      ...draft,
      currency: 'USD',
      source: 'effective',
      applied: '365',
    });
    expect(rpc.mock.calls[2][1].p_data).toMatchObject({
      applied: 36500,
      rate: '36.5',
    });
    await saveMovement({ id: draft.id, revision: 2, delete: true });
    expect(rpc.mock.calls[3][1].p_data).toEqual({ delete: true });
  });
  it('maps failures without exposing provider data', async () => {
    for (const code of ['PT402', 'PT409', '23505', 'PT400', 'PT422', 'other']) {
      rpc.mockResolvedValueOnce({ error: { code, message: 'private' } });
      expect(await saveMovement(draft)).toMatchObject({
        ok: false,
        message: expect.not.stringContaining('private'),
      });
    }
    rpc.mockRejectedValueOnce(Error());
    expect((await saveMovement(draft)).ok).toBe(false);
    expect(revalidate).not.toHaveBeenCalled();
  });
});
