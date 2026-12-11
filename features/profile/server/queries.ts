import 'server-only';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import type { ProfileData } from '../models/types';
import { signAvatarUrl } from '@/lib/supabase/avatars';

export async function getProfile(): Promise<ProfileData> {
  const user = await getCurrentUser();

  if (!user) redirect('/auth/login');

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, avatar_path')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !data) throw new Error('Could not load the profile.');

  return {
    email: user.email ?? '',
    emailConfirmed: !!user.email_confirmed_at,
    createdAt: user.created_at ?? null,
    displayName: data.display_name ?? '',
    avatarPath: data.avatar_path ?? null,
    avatarUrl: await signAvatarUrl(supabase, user.id, data.avatar_path),
    emailInitial:
      Array.from(user.email ?? '')[0]?.toLocaleUpperCase('es') || '?',
  };
}
