import 'server-only';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { workspace } from '../models/schemas';
export async function getWorkspace() {
  if (!(await getCurrentUser())) redirect('/auth/login');
  const db = await createClient();
  const { data, error } = await db.rpc('card_workspace');
  if (error) throw Error('Could not load cards and transfers');
  return workspace.parse(data);
}
