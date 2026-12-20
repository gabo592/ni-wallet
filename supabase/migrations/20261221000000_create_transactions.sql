begin;

create table public.exchange_rates (
  rate_date date primary key,
  base_currency public.account_currency not null default 'USD' check (base_currency='USD'),
  quote_currency public.account_currency not null default 'NIO' check (quote_currency='NIO'),
  provider text not null default 'BCN' check (provider='BCN'),
  rate numeric(30,16) not null check (rate > 0 and rate < 1000000),
  rate_text text generated always as (trim_scale(rate)::text) stored,
  fetched_at timestamptz not null default now()
);
alter table public.exchange_rates enable row level security;
revoke all on public.exchange_rates from public, anon, authenticated;
grant select on public.exchange_rates to authenticated;
grant insert on public.exchange_rates to service_role;
create policy rates_read on public.exchange_rates for select to authenticated using (true);

create table public.transactions (
  id uuid primary key,
  user_id uuid not null references auth.users on delete cascade,
  account_id uuid not null references public.accounts on delete cascade,
  category_id uuid not null references public.categories on delete cascade,
  kind public.category_kind not null,
  original_amount_cents bigint not null check (original_amount_cents between 1 and 99999999999999),
  original_currency public.account_currency not null,
  account_amount_cents bigint not null check (account_amount_cents between 1 and 99999999999999),
  exchange_rate numeric(30,16) check (exchange_rate > 0 and exchange_rate < 100000000000000),
  exchange_rate_source text check (exchange_rate_source in ('bcn','manual','effective')),
  reference_exchange_rate numeric(30,16) check (reference_exchange_rate > 0 and reference_exchange_rate < 1000000),
  transaction_date date not null,
  description text not null default '' check (length(description)<=200),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index transactions_history on public.transactions(user_id,transaction_date desc,created_at desc,id) where deleted_at is null;
create index transactions_balance on public.transactions(account_id,transaction_date) where deleted_at is null;
create index transactions_category on public.transactions(category_id,transaction_date);
alter table public.transactions enable row level security;
revoke all on public.transactions from public, anon, authenticated;
grant select on public.transactions to authenticated;
create policy transactions_read on public.transactions for select to authenticated
  using (user_id=(select auth.uid()) and deleted_at is null);

create view public.account_balances with (security_invoker=true) as
select a.*, (a.opening_cents + coalesce(sum(case when t.kind='income' then t.account_amount_cents else -t.account_amount_cents end),0))::text balance_cents
from public.accounts a left join public.transactions t on t.account_id=a.id and t.deleted_at is null
group by a.id;
revoke all on public.account_balances from public, anon, authenticated;
grant select on public.account_balances to authenticated;

-- All balance-affecting writes serialize on their accounts in UUID order.
create function public.save_transaction(p_id uuid,p_revision integer,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare
  owner_id uuid := auth.uid();
  prior public.transactions;
  item public.transactions;
  wallet public.accounts;
  today date;
  r numeric;
  converted numeric;
  removing boolean := p_data = '{"delete":true}'::jsonb;
begin
  if owner_id is null or p_revision is null or p_data is null then raise insufficient_privilege; end if;
  select (now() at time zone timezone)::date into strict today from public.profiles where id=owner_id;
  if p_revision <> 0 then
    select * into prior from public.transactions where id=p_id and user_id=owner_id and deleted_at is null for update;
    if not found or prior.revision<>p_revision then raise exception 'stale' using errcode='PT409'; end if;
  elsif removing then raise insufficient_privilege;
  end if;

  item.account_id := case when removing then prior.account_id else (p_data->>'account')::uuid end;
  perform id from public.accounts where user_id=owner_id and id in (prior.account_id,item.account_id) order by id for update;
  select * into strict wallet from public.accounts where user_id=owner_id and id=item.account_id;
  if removing then
    update public.transactions set deleted_at=now(),updated_at=now(),revision=revision+1 where id=prior.id;
  else
    if wallet.archived or exists(select from public.accounts where id=prior.account_id and currency<>wallet.currency) then
      raise exception 'invalid account' using errcode='PT422';
    end if;
    item.category_id := (p_data->>'category')::uuid;
    item.kind := (p_data->>'kind')::public.category_kind;
    perform id from public.categories where id=item.category_id and user_id=owner_id and kind=item.kind
      and (not archived or id=prior.category_id) for share;
    if not found then raise exception 'invalid category' using errcode='PT422'; end if;
    item.transaction_date := (p_data->>'date')::date;
    if not isfinite(item.transaction_date) or item.transaction_date>today then raise exception 'invalid date' using errcode='PT400'; end if;
    item.description := trim(p_data->>'description');
    item.original_currency := (p_data->>'currency')::public.account_currency;
    item.original_amount_cents := (p_data->>'original')::bigint;
    item.account_amount_cents := (p_data->>'applied')::bigint;
    if item.original_currency=wallet.currency then
      if item.original_amount_cents<>item.account_amount_cents then raise exception 'invalid amount'; end if;
    else
      item.exchange_rate_source := p_data->>'source';
      item.reference_exchange_rate := (p_data->>'reference')::numeric;
      if item.exchange_rate_source='effective' then
        item.exchange_rate := round(case when wallet.currency='NIO'
          then item.account_amount_cents::numeric(40,20)/item.original_amount_cents
          else item.original_amount_cents::numeric(40,20)/item.account_amount_cents end,16);
      else
        r := (p_data->>'rate')::numeric;
        if item.exchange_rate_source is null or r is null or r<=0 or scale(r)>16 or r>=1000000
          or (item.exchange_rate_source='bcn' and item.reference_exchange_rate is distinct from r)
          then raise exception 'invalid rate'; end if;
        item.exchange_rate := r;
        -- Compare exact boundaries to avoid division rounding near half a cent.
        if wallet.currency='NIO' then
          converted := round(item.original_amount_cents*r);
        else
          converted := div(2*item.original_amount_cents+r,2*r);
        end if;
        if converted<>item.account_amount_cents then raise exception 'invalid conversion'; end if;
      end if;
    end if;
    item.id:=p_id;
    item.user_id:=owner_id;
    item.revision:=p_revision+1;
    item.created_at:=coalesce(prior.created_at,now());
    item.updated_at:=now();
    if p_revision=0 then
      insert into public.transactions select item.*;
    else
      update public.transactions set
        (account_id,category_id,kind,transaction_date,description,original_currency,original_amount_cents,
         account_amount_cents,exchange_rate_source,exchange_rate,reference_exchange_rate,updated_at,revision) =
        (item.account_id,item.category_id,item.kind,item.transaction_date,item.description,item.original_currency,item.original_amount_cents,
         item.account_amount_cents,item.exchange_rate_source,item.exchange_rate,item.reference_exchange_rate,item.updated_at,item.revision)
      where id=prior.id;
    end if;
  end if;

  if exists (
    select from (
      select a.opening_cents + sum(sum(case when t.kind='income' then t.account_amount_cents else -t.account_amount_cents end))
        over(partition by a.id order by t.transaction_date) as closing
      from public.accounts a join public.transactions t on t.account_id=a.id
      where a.id in (item.account_id,prior.account_id) and t.deleted_at is null
      group by a.id,t.transaction_date
    ) daily where closing<0
  ) then raise exception 'insufficient funds' using errcode='PT402'; end if;
end;
$$;
revoke all on function public.save_transaction(uuid,integer,jsonb) from public,anon;
grant execute on function public.save_transaction(uuid,integer,jsonb) to authenticated;

-- A single snapshot for the entire filtered summary and the requested page.
create function public.transaction_page(filters jsonb)
returns jsonb language sql stable security invoker set search_path='' as $$
  with matches as materialized (
    select t.id,t.account_id as account,t.category_id as category,t.kind,t.transaction_date as date,
      t.description,t.original_currency as currency,t.original_amount_cents as original,t.account_amount_cents as applied,
      trim_scale(t.exchange_rate)::text as rate,t.exchange_rate_source as source,trim_scale(t.reference_exchange_rate)::text as reference,
      t.revision,t.created_at,a.currency as denomination
    from public.transactions t join public.accounts a on a.id=t.account_id join public.categories c on c.id=t.category_id
    where t.user_id=auth.uid() and t.deleted_at is null
      and t.transaction_date >= (filters->>'start')::date and t.transaction_date < (filters->>'end')::date
      and (filters->>'account' is null or t.account_id=(filters->>'account')::uuid)
      and (filters->>'category' is null or t.category_id=(filters->>'category')::uuid)
      and (filters->>'kind' is null or t.kind=(filters->>'kind')::public.category_kind)
      and strpos(lower(concat_ws(' ',t.description,c.name,a.name)),lower(filters->>'search'))>0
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
