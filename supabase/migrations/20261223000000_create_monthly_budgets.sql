begin;

create table public.monthly_budgets (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  currency public.account_currency not null,
  limit_cents bigint not null check (limit_cents between 1 and 99999999999999),
  primary key (user_id, month, category_id, currency)
);

create index monthly_budgets_category on public.monthly_budgets (category_id);
create index card_purchase_budget_lookup
  on public.card_operations (user_id, category_id, posted_currency, operation_date)
  where kind = 'purchase';

alter table public.monthly_budgets enable row level security;
revoke all on public.monthly_budgets from public, anon, authenticated;
grant select on public.monthly_budgets to authenticated;
grant insert (category_id, month, currency, limit_cents) on public.monthly_budgets to authenticated;
grant update (limit_cents) on public.monthly_budgets to authenticated;

create policy monthly_budgets_read on public.monthly_budgets
  for select to authenticated using ((select auth.uid()) = user_id);

create policy monthly_budgets_create on public.monthly_budgets
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.categories c
      where c.id = monthly_budgets.category_id
        and c.user_id = monthly_budgets.user_id
        and c.kind = 'expense' and not c.archived
    )
  );

create policy monthly_budgets_edit on public.monthly_budgets
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.budget_month(p_month date default null) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with selection as (
    select p.id, p.default_currency,
      (now() at time zone p.timezone)::date as today,
      date_trunc('month', coalesce(p_month, (now() at time zone p.timezone)::date)::timestamp)::date as month
    from public.profiles p
    where p.id = (select auth.uid())
  )
  select jsonb_build_object(
    'month', to_char(s.month, 'YYYY-MM'),
    'today', s.today,
    'defaultCurrency', s.default_currency,
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.name, c.id)
      from public.categories c
      where c.user_id = s.id and c.kind = 'expense' and not c.archived
    ), '[]'::jsonb),
    'budgets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'categoryId', b.category_id, 'categoryName', c.name, 'currency', b.currency,
        'limitCents', b.limit_cents::text, 'spentCents', spending.cents
      ) order by c.name, c.id, b.currency)
      from public.monthly_budgets b
      join public.categories c on c.id = b.category_id and c.user_id = s.id
      cross join lateral (
        select coalesce(sum(amounts.cents), 0)::text as cents
        from (
          select t.account_amount_cents as cents
          from public.transactions t
          join public.accounts a on a.id = t.account_id and a.user_id = s.id
          where t.user_id = s.id and t.category_id = b.category_id and t.kind = 'expense'
            and t.deleted_at is null and a.currency = b.currency
            and t.transaction_date >= s.month and t.transaction_date < s.month + interval '1 month'
          union all
          select o.posted_cents
          from public.card_operations o
          where o.user_id = s.id and o.category_id = b.category_id and o.kind = 'purchase'
            and o.posted_currency = b.currency
            and o.operation_date >= s.month and o.operation_date < s.month + interval '1 month'
        ) amounts
      ) spending
      where b.user_id = s.id and b.month = s.month
    ), '[]'::jsonb)
  )
  from selection s;
$$;

revoke all on function public.budget_month(date) from public, anon, authenticated;
grant execute on function public.budget_month(date) to authenticated;

commit;
