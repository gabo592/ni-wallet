import 'server-only';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { signAvatarUrl } from '@/lib/supabase/avatars';
import type { Viewer } from '../models/types';

export async function getViewer(): Promise<Viewer> {
  const user = await getCurrentUser();

  if (!user) redirect('/auth/login');

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, avatar_path')
    .eq('id', user.id)
    .maybeSingle();

  if (error) throw new Error('Could not load the viewer profile.');

  const email = user.email ?? '';
  const name = data?.display_name?.trim() || email;
  const image = await signAvatarUrl(supabase, user.id, data?.avatar_path);

  return {
    name,
    email,
    initial: Array.from(name)[0]?.toLocaleUpperCase('es') || '?',
    image: image ?? undefined,
  };
}
