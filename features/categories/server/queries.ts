import 'server-only';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import type { CategoryData } from '../models/types';

export async function getCategories(): Promise<CategoryData> {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/login');
  const db = await createClient();
  const page = (start: number) =>
    db
      .from('categories')
      .select('id,name,kind,color,icon,archived', {
        count: 'exact',
      })
      .eq('user_id', user.id)
      .order('name')
      .order('id')
      .range(start, start + 999);
  const rows = await page(0);
  if (!rows.data || rows.count === null)
    throw new Error('Could not load all categories.');
  const categories = rows.data;
  while (categories.length < rows.count) {
    const next = await page(categories.length);
    if (!next.data?.length || next.count !== rows.count)
      throw new Error('Could not load all categories.');
    categories.push(...next.data);
  }
  return {
    categories,
  };
}
