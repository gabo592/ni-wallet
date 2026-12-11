import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types';
import { signAvatarUrl, AVATAR_URL_TTL } from '../avatars';
describe('signAvatarUrl', () => {
  const path = 'user-id/10000000-0000-0000-0000-000000000001.webp';
  const sign = vi.fn();
  const from = vi.fn(() => ({ createSignedUrl: sign }));
  const client = { storage: { from } } as unknown as SupabaseClient<Database>;
  it.each([
    null,
    undefined,
    'other/file.webp',
    'user-id/../file.webp',
    'https://example.com/photo.png',
    'user-id/------------------------------------.webp',
    'user-id/100000000000000000000000000000000000.webp',
    'user-id/10000000-0000-0000-0000-000000000001.webp/extra',
  ])('does not sign absent or unsafe paths: %s', async (value) => {
    expect(await signAvatarUrl(client, 'user-id', value)).toBeNull();
    expect(sign).not.toHaveBeenCalled();
  });
  it('signs only the own object with a limited lifetime', async () => {
    sign.mockResolvedValue({
      data: { signedUrl: 'https://local.test/signed' },
      error: null,
    });
    expect(await signAvatarUrl(client, 'user-id', path)).toBe(
      'https://local.test/signed',
    );
    expect(from).toHaveBeenCalledWith('avatars');
    expect(sign).toHaveBeenCalledWith(path, AVATAR_URL_TTL);
  });
  it('falls back safely on provider errors', async () => {
    sign.mockResolvedValue({ data: null, error: {} });
    expect(await signAvatarUrl(client, 'user-id', path)).toBeNull();
  });
  it('falls back safely on transport failures', async () => {
    sign.mockRejectedValue(new Error('offline'));
    expect(await signAvatarUrl(client, 'user-id', path)).toBeNull();
  });
});
