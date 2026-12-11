import { describe, expect, it, vi } from 'vitest';
import { getCurrentUser } from '../session';
import { requireUser } from '../require-user';

vi.mock('../session', () => ({ getCurrentUser: vi.fn() }));

describe('require-user', () => {
  it('rejects operations without an authenticated user', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow('Authentication is required');
  });

  it('returns the authenticated user', async () => {
    const user = { id: 'user-a' } as NonNullable<
      Awaited<ReturnType<typeof getCurrentUser>>
    >;
    vi.mocked(getCurrentUser).mockResolvedValue(user);
    expect(await requireUser()).toBe(user);
  });
  it('preserves Auth service failures instead of reporting an unauthenticated user', async () => {
    const failure = new Error('Auth unavailable');
    vi.mocked(getCurrentUser).mockRejectedValue(failure);
    await expect(requireUser()).rejects.toBe(failure);
  });
});
