import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';

export const AVATAR_BUCKET = 'avatars';
export const AVATAR_URL_TTL = 3600;

export async function signAvatarUrl(
  supabase: SupabaseClient<Database>,
  userId: string,
  avatarPath: string | null | undefined,
): Promise<string | null> {
  if (
    !avatarPath ||
    !avatarPath.startsWith(`${userId}/`) ||
    !/^[^/]+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/.test(
      avatarPath,
    )
  )
    return null;

  try {
    const { data, error } = await supabase.storage
      .from(AVATAR_BUCKET)
      .createSignedUrl(avatarPath, AVATAR_URL_TTL);

    return error ? null : data.signedUrl;
  } catch {
    return null;
  }
}
