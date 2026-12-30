import { describe, it, expect, vi } from 'vitest';
import { saveOperation, setCardDeleted } from '../actions';
const { user, insert, update, eq, maybeSingle, rpc, refresh } = vi.hoisted(
  () => ({
    user: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
    rpc: vi.fn(),
    refresh: vi.fn(),
  }),
);
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: user }));
vi.mock('next/cache', () => ({ revalidatePath: refresh }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({ from: () => ({ insert, update }), rpc }),
}));
describe('saveOperation', () => {
  const card = {
    id: crypto.randomUUID(),
    kind: 'card',
    name: 'Viajes',
    limit: '3000',
    currency: 'USD',
    brand: 'visa',
  };
  it('validates before writing and requires a session', async () => {
    expect((await saveOperation({ ...card, brand: null })).ok).toBe(false);
    user.mockResolvedValue(null);
    expect((await saveOperation(card)).ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });
  it('stores an optional suffix without numeric conversion', async () => {
    user.mockResolvedValue({ id: 'owner' });
    insert.mockResolvedValue({ error: null });
    for (const lastFour of ['', '0007']) {
      expect(await saveOperation({ ...card, lastFour })).toEqual({ ok: true });
      expect(insert).toHaveBeenLastCalledWith(
        expect.objectContaining({
          last_four: lastFour || null,
          brand: 'visa',
          limit_cents: 300000,
        }),
      );
    }
  });
  it('updates only the selected card and reports missing rows', async () => {
    user.mockResolvedValue({ id: 'owner' });
    update.mockReturnValue({ eq });
    eq.mockReturnValue({ select: () => ({ maybeSingle }) });
    maybeSingle
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({ data: { id: card.id }, error: null })
      .mockResolvedValueOnce({ data: null, error: { code: 'unknown' } });
    const input = {
      ...card,
      kind: 'edit',
      nextCutoff: '2027-01-15',
      previousNio: '1.25',
      previousUsd: '2.50',
      reportedNio: '52.50',
      reportedUsd: '0',
    };
    expect((await saveOperation(input)).ok).toBe(false);
    expect(await saveOperation(input)).toEqual({ ok: true });
    expect(eq).toHaveBeenCalledWith('id', card.id);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        next_cutoff: '2027-01-15',
        next_payment: null,
        previous_nio_cents: 125,
        previous_usd_cents: 250,
        reported_nio_cents: 5250,
        reported_usd_cents: 0,
      }),
    );
    expect((await saveOperation(input)).ok).toBe(false);
  });
  it('handles conflicts and transport errors', async () => {
    user.mockResolvedValue({ id: 'owner' });
    const op = {
      ...card,
      kind: 'payment',
      card: card.id,
      origin: crypto.randomUUID(),
      date: '2025-01-01',
      original: '5',
      posted: '5',
      originalCurrency: 'USD',
      postedCurrency: 'USD',
      description: '',
    };
    rpc.mockResolvedValueOnce({ error: null });
    expect(await saveOperation(op)).toEqual({ ok: true });
    rpc.mockResolvedValueOnce({ error: { code: 'PT409' } });
    expect(await saveOperation(op)).toEqual({
      ok: false,
      message: 'Restaura la tarjeta antes de registrar otra operación.',
    });
    for (const code of ['PT402', 'PT422', '23505', 'unknown']) {
      rpc.mockResolvedValueOnce({ error: { code } });
      expect((await saveOperation(op)).ok).toBe(false);
    }
    rpc.mockRejectedValueOnce(Error());
    expect((await saveOperation(op)).ok).toBe(false);
  });
});

describe('setCardDeleted', () => {
  it('validates input, requires identity, and maps missing cards and errors', async () => {
    const id = crypto.randomUUID();
    expect((await setCardDeleted('bad', true)).ok).toBe(false);
    user.mockResolvedValueOnce(null).mockResolvedValue({ id: 'owner' });
    expect((await setCardDeleted(id, true)).ok).toBe(false);
    rpc
      .mockResolvedValueOnce({ data: false, error: null })
      .mockResolvedValueOnce({ data: true, error: null })
      .mockResolvedValueOnce({ error: {} });
    expect((await setCardDeleted(id, true)).ok).toBe(false);
    expect(await setCardDeleted(id, false)).toEqual({ ok: true });
    expect(rpc).toHaveBeenLastCalledWith('set_card_deleted', {
      card_id: id,
      deleted: false,
    });
    expect((await setCardDeleted(id, true)).ok).toBe(false);
    rpc.mockRejectedValueOnce(Error());
    expect((await setCardDeleted(id, true)).ok).toBe(false);
  });
});
