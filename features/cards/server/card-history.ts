import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  historyPageSize,
  historyWindow,
  type HistoryParams,
} from '../models/card-history';

export async function getCardHistory(cardId: string, params: HistoryParams) {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/login');
  if (!z.uuid().safeParse(cardId).success) notFound();

  const db = await createClient();
  const [cardResult, profileResult] = await Promise.all([
    db
      .from('credit_cards')
      .select('id,name,next_cutoff')
      .eq('id', cardId)
      .eq('user_id', user.id)
      .maybeSingle(),
    db.from('profiles').select('timezone').eq('id', user.id).single(),
  ]);
  if (cardResult.error) throw Error('Could not load credit card');
  if (!cardResult.data) notFound();
  if (profileResult.error || !profileResult.data)
    throw Error('Missing card history timezone');

  const card = cardResult.data;
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: profileResult.data.timezone,
  }).format(new Date());
  const window = historyWindow(params, today, card.next_cutoff);
  const result = { card, today, window };
  let query = db
    .from('card_operations')
    .select(
      'id,kind,description,operation_date,original_currency,posted_currency,original_cents,posted_cents',
      { count: 'exact' },
    )
    .eq('user_id', user.id)
    .eq('card_id', card.id);

  if (window.view === 'statements') {
    if (!window.cycle) return { ...result, rows: [], count: 0 };
    query = query
      .in('kind', ['purchase', 'payment'])
      .gt('operation_date', window.cycle.start)
      .lte('operation_date', window.cycle.end);
  } else {
    if (window.invalid) return { ...result, rows: [], count: 0 };
    query = query
      .eq('kind', 'purchase')
      .gte('operation_date', window.start)
      .lte('operation_date', window.end);
  }
  const offset = (window.page - 1) * historyPageSize;
  const { data, error, count } = await query
    .order('operation_date', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id')
    .range(offset, offset + historyPageSize - 1);
  if (error && !(window.page > 1 && error.code === 'PGRST103')) {
    throw Error('Could not load credit card operations');
  }
  return { ...result, rows: data ?? [], count: count ?? 0 };
}
