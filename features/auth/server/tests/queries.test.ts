import { describe, expect, it, vi } from 'vitest';
import { getViewer } from '../queries';
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  single: vi.fn(),
  eq: vi.fn(),
  select: vi.fn(),
  from: vi.fn(),
}));
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: mocks.user }));
vi.mock('next/navigation', () => ({
  redirect: () => {
    throw new Error('redirect');
  },
}));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    from: mocks.from.mockReturnValue({
      select: mocks.select.mockReturnValue({
        eq: mocks.eq.mockReturnValue({ maybeSingle: mocks.single }),
      }),
    }),
  }),
}));
describe('getViewer', () => {
  it.each([
    [
      ' Gabriel Aviles ',
      'gabriel@example.com',
      'https://example.com/avatar.png',
      'Gabriel Aviles',
      'G',
    ],
    [null, 'alice@example.com', null, 'alice@example.com', 'A'],
    ['  ', 'élena@example.com', 42, 'élena@example.com', 'É'],
    [null, undefined, 'javascript:invalid', '', '?'],
  ])(
    'selects a safe avatar and initial for %s',
    async (name, email, avatar, expectedName, initial) => {
      mocks.user.mockResolvedValue({
        id: 'verified-id',
        email,
        user_metadata: { avatar_url: avatar },
        access_token: 'secret',
      });
      mocks.single.mockResolvedValue({
        data: { display_name: name },
        error: null,
      });
      expect(await getViewer()).toEqual({
        name: expectedName,
        email: email ?? '',
        initial,
        image: undefined,
      });
      expect(mocks.select).toHaveBeenCalledWith('display_name, avatar_path');
      expect(mocks.eq).toHaveBeenCalledWith('id', 'verified-id');
    },
  );
  it('falls back to email without a profile', async () => {
    mocks.user.mockResolvedValue({
      id: 'id',
      email: 'a@example.com',
      user_metadata: {},
    });
    mocks.single.mockResolvedValue({ data: null, error: null });
    expect((await getViewer()).initial).toBe('A');
  });
  it('redirects an unauthenticated viewer', async () => {
    mocks.user.mockResolvedValue(null);
    await expect(getViewer()).rejects.toThrow('redirect');
  });
  it('reports profile read errors', async () => {
    mocks.user.mockResolvedValue({ id: 'id' });
    mocks.single.mockResolvedValue({ error: {} });
    await expect(getViewer()).rejects.toThrow(
      'Could not load the viewer profile.',
    );
  });
});
