import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getProfile } from '../queries';
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  client: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  single: vi.fn(),
  redirect: vi.fn(() => {
    throw new Error('redirect');
  }),
}));
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: mocks.user }));
vi.mock('@/lib/supabase/server', () => ({ createClient: mocks.client }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
beforeEach(() => {
  mocks.user.mockResolvedValue({ id: 'verified-id', access_token: 'secret' });
  mocks.client.mockResolvedValue({ from: () => ({ select: mocks.select }) });
  mocks.select.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockReturnValue({ maybeSingle: mocks.single });
});
describe('getProfile', () => {
  it('returns only the identity metadata needed by the read-only summary', async () => {
    mocks.user.mockResolvedValue({
      id: 'verified-id',
      email: 'ana@example.test',
      email_confirmed_at: '2026-08-01T00:00:00Z',
      created_at: '2026-08-01T00:00:00Z',
      access_token: 'secret',
      identities: [{ secret: true }],
    });
    mocks.single.mockResolvedValue({
      data: { display_name: 'Ana', avatar_path: null },
      error: null,
    });
    expect(await getProfile()).toEqual({
      displayName: 'Ana',
      avatarPath: null,
      avatarUrl: null,
      emailInitial: 'A',
      email: 'ana@example.test',
      emailConfirmed: true,
      createdAt: '2026-08-01T00:00:00Z',
    });
  });
  it.each(['Gabriel', null])(
    'returns only editable profile data for %s',
    async (display_name) => {
      mocks.single.mockResolvedValue({ data: { display_name }, error: null });
      expect(await getProfile()).toEqual({
        displayName: display_name ?? '',
        avatarPath: null,
        avatarUrl: null,
        emailInitial: '?',
        email: '',
        emailConfirmed: false,
        createdAt: null,
      });
      expect(mocks.eq).toHaveBeenCalledWith('id', 'verified-id');
      expect(mocks.select).toHaveBeenCalledWith('display_name, avatar_path');
    },
  );
  it('redirects an absent session without reading private data', async () => {
    mocks.user.mockResolvedValue(null);
    await expect(getProfile()).rejects.toThrow('redirect');
    expect(mocks.redirect).toHaveBeenCalledWith('/auth/login');
    expect(mocks.client).not.toHaveBeenCalled();
  });
  it.each([
    { data: null, error: null },
    { data: null, error: {} },
  ])(
    'fails clearly on missing profiles or provider errors',
    async (response) => {
      mocks.single.mockResolvedValue(response);
      await expect(getProfile()).rejects.toThrow('Could not load the profile.');
    },
  );
});
