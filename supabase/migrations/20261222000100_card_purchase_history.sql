begin;
create or replace function public.transaction_page(filters jsonb)
returns jsonb language sql stable security invoker set search_path='' as $$
  with matches as materialized (
    select t.id,t.account_id as account,t.category_id as category,t.kind,t.transaction_date as date,
      t.description,t.original_currency as currency,t.original_amount_cents as original,t.account_amount_cents as applied,
      trim_scale(t.exchange_rate)::text as rate,t.exchange_rate_source as source,trim_scale(t.reference_exchange_rate)::text as reference,
      t.revision,t.created_at,a.currency as denomination,null::jsonb as card
    from public.transactions t join public.accounts a on a.id=t.account_id join public.categories c on c.id=t.category_id
    where t.user_id=auth.uid() and t.deleted_at is null
      and t.transaction_date >= (filters->>'start')::date and t.transaction_date < (filters->>'end')::date
      and (filters->>'account' is null or t.account_id=(filters->>'account')::uuid)
      and (filters->>'category' is null or t.category_id=(filters->>'category')::uuid)
      and (filters->>'kind' is null or t.kind=(filters->>'kind')::public.category_kind)
      and strpos(lower(concat_ws(' ',t.description,c.name,a.name)),lower(filters->>'search'))>0
    union all
    select o.id,o.card_id,o.category_id,'expense'::public.category_kind,o.operation_date,o.description,
      o.original_currency,o.original_cents,o.posted_cents,trim_scale(o.rate)::text,
      case when o.rate is not null then 'effective' end,null::text,1,o.created_at,o.posted_currency,
      jsonb_build_object('name',cc.name,'currency',o.posted_currency)
    from public.card_operations o join public.credit_cards cc on cc.id=o.card_id join public.categories c on c.id=o.category_id
    where o.kind='purchase' and o.operation_date >= (filters->>'start')::date and o.operation_date < (filters->>'end')::date
      and (filters->>'account' is null or o.card_id=(filters->>'account')::uuid)
      and (filters->>'category' is null or o.category_id=(filters->>'category')::uuid)
      and (filters->>'kind' is null or filters->>'kind'='expense')
      and strpos(lower(concat_ws(' ',o.description,c.name,cc.name)),lower(filters->>'search'))>0
  ), totals as (
    select denomination as currency, coalesce(sum(applied) filter(where kind='income'),0)::text income,
      coalesce(sum(applied) filter(where kind='expense'),0)::text expense
    from matches group by denomination order by denomination
  ), page as (
    select * from matches order by date desc,created_at desc,id limit 25 offset (filters->>'offset')::integer
  )
  select jsonb_build_object(
    'count',(select count(*) from matches),
    'totals',coalesce((select jsonb_agg(totals) from totals),'[]'),
    'rows',coalesce((select jsonb_agg(to_jsonb(page)-'created_at'-'denomination' order by date desc,created_at desc,id) from page),'[]'),
    'accounts',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'currency',currency,'balance',balance_cents,'archived',archived) order by name,id) from public.account_balances),'[]'),
    'categories',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'kind',kind,'archived',archived,'color',color,'icon',icon) order by name,id) from public.categories),'[]')
  );
$$;
revoke all on function public.transaction_page(jsonb) from public,anon;
grant execute on function public.transaction_page(jsonb) to authenticated;
commit;
