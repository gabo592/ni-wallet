import 'server-only';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { pageSchema, filtersFor, type Params } from '../models/schemas';

export async function getHistory(params: Params) {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/login');
  const db = await createClient();
  const { data: profile } = await db
    .from('profiles')
    .select('timezone')
    .eq('id', user.id)
    .single();
  if (!profile) throw Error('Missing transaction timezone');
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: profile.timezone,
  }).format(new Date());
  const filters = filtersFor(params, today);
  const { data } = await db.rpc('transaction_page', { filters });
  return { ...pageSchema.parse(data), today, filters };
}
