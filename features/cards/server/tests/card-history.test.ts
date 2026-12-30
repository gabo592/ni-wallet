import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { getCardHistory } from '../card-history';

vi.mock('@/lib/auth/session', () => ({ getCurrentUser: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }));

const owner = 'owner';
const id = '4a08ab26-7083-4595-80ae-4aa2a57ce8bf';
const card = { id, name: 'Viajes', next_cutoff: '2026-12-06' };

function setup() {
  const table = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockResolvedValue({ data: [{ id: 'op' }], count: 26 }),
  };
  const credit = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: card }),
  };
  const profile = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi
      .fn()
      .mockResolvedValue({ data: { timezone: 'America/Managua' } }),
  };
  const from = vi.fn(
    (name: string) =>
      ({ credit_cards: credit, profiles: profile, card_operations: table })[
        name
      ],
  );
  vi.mocked(createClient).mockResolvedValue({ from } as unknown as Awaited<
    ReturnType<typeof createClient>
  >);
  return { table, credit, profile, from };
}

describe('getCardHistory', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-01-07T02:00:00Z'));
    vi.mocked(getCurrentUser).mockResolvedValue({ id: owner } as NonNullable<
      Awaited<ReturnType<typeof getCurrentUser>>
    >);
  });
  afterEach(() => vi.useRealTimers());

  it('redirects unauthenticated requests and rejects malformed card IDs before querying', async () => {
    vi.mocked(getCurrentUser).mockResolvedValueOnce(null);
    await expect(getCardHistory(id, {})).rejects.toMatchObject({
      digest: expect.stringContaining('/auth/login'),
    });
    await expect(getCardHistory('malformed', {})).rejects.toMatchObject({
      digest: expect.stringContaining('404'),
    });
    expect(createClient).not.toHaveBeenCalled();
  });

  it('handles missing owned cards and provider failures', async () => {
    const { credit, profile, from } = setup();
    credit.maybeSingle.mockResolvedValueOnce({ data: null });
    await expect(getCardHistory(id, {})).rejects.toMatchObject({
      digest: expect.stringContaining('404'),
    });
    expect(from).not.toHaveBeenCalledWith('card_operations');
    credit.maybeSingle.mockResolvedValueOnce({ error: new Error('provider') });
    await expect(getCardHistory(id, {})).rejects.toThrow(
      'Could not load credit card',
    );
    profile.single
      .mockResolvedValueOnce({ error: new Error('provider') })
      .mockResolvedValueOnce({ data: null });
    await expect(getCardHistory(id, {})).rejects.toThrow(
      'Missing card history timezone',
    );
    await expect(getCardHistory(id, {})).rejects.toThrow(
      'Missing card history timezone',
    );
  });

  it('queries only owned purchases for the inclusive range and paginates deterministically', async () => {
    const { table, credit } = setup();
    const result = await getCardHistory(id, {
      page: '2',
      period: 'custom',
      from: '2026-12-31',
      to: '2027-01-06',
    });
    expect(credit.eq.mock.calls).toEqual([
      ['id', id],
      ['user_id', owner],
    ]);
    expect(table.eq.mock.calls).toEqual([
      ['user_id', owner],
      ['card_id', id],
      ['kind', 'purchase'],
    ]);
    expect(table.gte).toHaveBeenCalledWith('operation_date', '2026-12-31');
    expect(table.lte).toHaveBeenCalledWith('operation_date', '2027-01-06');
    expect(table.order.mock.calls).toEqual([
      ['operation_date', { ascending: false }],
      ['created_at', { ascending: false }],
      ['id'],
    ]);
    expect(table.range).toHaveBeenCalledWith(25, 49);
    expect(result).toMatchObject({
      today: '2027-01-06',
      rows: [{ id: 'op' }],
      count: 26,
    });
  });

  it('uses an exclusive opening cutoff and includes purchases and payments', async () => {
    const { table } = setup();
    await getCardHistory(id, { view: 'statements' });
    expect(table.in).toHaveBeenCalledWith('kind', ['purchase', 'payment']);
    expect(table.gt).toHaveBeenCalledWith('operation_date', '2026-12-06');
    expect(table.lte).toHaveBeenCalledWith('operation_date', '2027-01-06');
  });

  it('does not execute a ledger query for invalid dates or an unconfigured cutoff', async () => {
    const { table, credit } = setup();
    expect(await getCardHistory(id, { period: 'custom' })).toMatchObject({
      rows: [],
      count: 0,
    });
    credit.maybeSingle.mockResolvedValueOnce({
      data: { ...card, next_cutoff: null },
    });
    expect(await getCardHistory(id, { view: 'statements' })).toMatchObject({
      rows: [],
      count: 0,
    });
    expect(table.range).not.toHaveBeenCalled();
  });

  it('handles an out-of-range page and surfaces unrelated provider failures', async () => {
    const { table } = setup();
    table.range
      .mockResolvedValueOnce({ error: { code: 'PGRST103' } })
      .mockResolvedValueOnce({ error: { code: 'other' } });
    expect(await getCardHistory(id, { page: '2' })).toMatchObject({
      rows: [],
      count: 0,
    });
    await expect(getCardHistory(id, { page: '2' })).rejects.toThrow(
      'Could not load credit card operations',
    );
  });
});
