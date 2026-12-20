import 'server-only';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { accountBalancesSchema, currency } from '../models/schemas';
import type { AccountData } from '../models/types';

export async function getAccounts(): Promise<AccountData> {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/login');
  const db = await createClient();
  const page = (start: number) =>
    db
      .from('account_balances')
      .select('id,name,kind,color,icon,balance_cents,currency,archived', {
        count: 'exact',
      })
      .eq('user_id', user.id)
      .order('created_at')
      .order('id')
      .range(start, start + 999);
  const [profile, rows] = await Promise.all([
    db.from('profiles').select('default_currency').eq('id', user.id).single(),
    page(0),
  ]);
  if (!profile.data || !rows.data || rows.count === null)
    throw new Error('Could not load all accounts.');
  const accounts = rows.data;
  while (accounts.length < rows.count) {
    const next = await page(accounts.length);
    if (!next.data?.length || next.count !== rows.count)
      throw new Error('Could not load all accounts.');
    accounts.push(...next.data);
  }
  const balances = accountBalancesSchema.safeParse(accounts);
  if (!balances.success) throw new Error('Invalid account balance data.');
  return {
    defaultCurrency: currency.parse(profile.data.default_currency),
    accounts: balances.data,
  };
}
