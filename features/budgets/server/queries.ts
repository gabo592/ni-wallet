import 'server-only';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { budgetData, budgetMonth } from '../models/schemas';

export async function getBudgets(month: string | string[] | undefined) {
  if (!(await getCurrentUser())) redirect('/auth/login');
  const parsed = budgetMonth.safeParse(month);
  const db = await createClient();
  const { data, error } = await db.rpc(
    'budget_month',
    parsed.success ? { p_month: parsed.data + '-01' } : {},
  );
  if (error) throw Error('Could not load monthly budgets');
  return budgetData.parse(data);
}
