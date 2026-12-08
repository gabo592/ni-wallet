import { describe, expect, it, vi } from 'vitest';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '../session';

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }));

function respond(user: unknown, error: unknown) {
  const getUser = vi.fn().mockResolvedValue({ data: { user }, error });
  vi.mocked(createClient).mockResolvedValue({
    auth: { getUser },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
  return getUser;
}

describe('session', () => {
  it('returns the identity verified by Auth', async () => {
    const user = { id: 'user-a' };
    const getUser = respond(user, null);
    expect(await getCurrentUser()).toEqual(user);
    expect(getUser).toHaveBeenCalledOnce();
  });

  it.each([
    { name: 'AuthSessionMissingError' },
    { name: 'AuthApiError', status: 401 },
    { name: 'AuthApiError', status: 403 },
  ])('returns null for a missing or invalid session: %j', async (error) => {
    respond(null, error);
    expect(await getCurrentUser()).toBeNull();
  });

  it('does not treat a service outage as a missing session', async () => {
    const error = new Error('Auth unavailable');
    respond(null, error);
    await expect(getCurrentUser()).rejects.toBe(error);
  });
});
