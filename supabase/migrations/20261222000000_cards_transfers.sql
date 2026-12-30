begin;
create table public.credit_cards (
 id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
 name text not null check(length(trim(name)) between 1 and 60),
 currency public.account_currency not null, limit_cents bigint not null check(limit_cents between 1 and 99999999999999)
);
create table public.card_operations (
 id uuid primary key, user_id uuid not null references auth.users on delete cascade,
 kind text not null check(kind in ('purchase','payment','transfer')),
 card_id uuid references public.credit_cards on delete cascade,
 origin uuid references public.accounts on delete cascade, destination uuid references public.accounts on delete cascade,
 category_id uuid references public.categories on delete cascade,
 operation_date date not null, description text not null check(length(description)<=200),
 original_currency public.account_currency not null, posted_currency public.account_currency not null,
 original_cents bigint not null check(original_cents between 1 and 99999999999999),
 posted_cents bigint not null check(posted_cents between 1 and 99999999999999),
 rate numeric generated always as (case when original_currency=posted_currency then null when original_currency='USD' then round(posted_cents::numeric(40,20)/original_cents,16) else round(original_cents::numeric(40,20)/posted_cents,16) end) stored,
 created_at timestamptz not null default now(),
 check(original_currency<>posted_currency or original_cents=posted_cents),
 check(case kind when 'purchase' then card_id is not null and origin is null and destination is null and category_id is not null when 'payment' then card_id is not null and origin is not null and destination is null and category_id is null else card_id is null and origin<>destination and origin is not null and destination is not null and category_id is null end)
);
create index card_operations_owner_date on public.card_operations(user_id,operation_date desc,id);
create index card_operations_card on public.card_operations(card_id,posted_currency,operation_date);
create index card_operations_origin on public.card_operations(origin,operation_date);
create index card_operations_destination on public.card_operations(destination,operation_date);
create index credit_cards_owner on public.credit_cards(user_id);
alter table public.credit_cards enable row level security;
alter table public.card_operations enable row level security;
revoke all on public.credit_cards,public.card_operations from public,anon,authenticated;
grant select on public.credit_cards,public.card_operations to authenticated;
grant insert(id,name,currency,limit_cents) on public.credit_cards to authenticated;
create policy cards_read on public.credit_cards for select to authenticated using (user_id=(select auth.uid()));
create policy cards_insert on public.credit_cards for insert to authenticated with check(user_id=(select auth.uid()));
create policy operations_read on public.card_operations for select to authenticated using(user_id=(select auth.uid()));

create view public.wallet_entries with(security_invoker=true) as
 select account_id, transaction_date as day, case kind when 'income' then account_amount_cents else -account_amount_cents end as delta from public.transactions where deleted_at is null
 union all select origin,operation_date,-original_cents from public.card_operations where origin is not null
 union all select destination,operation_date,posted_cents from public.card_operations where destination is not null;
revoke all on public.wallet_entries from public,anon,authenticated;
grant select on public.wallet_entries to authenticated;
create or replace view public.account_balances with(security_invoker=true) as
select a.*,(a.opening_cents+coalesce(sum(e.delta),0))::text balance_cents from public.accounts a left join public.wallet_entries e on e.account_id=a.id group by a.id;
create function public.check_wallet_closings(ids uuid[]) returns void language plpgsql set search_path='' as $$
begin
if exists(select from (select a.opening_cents+sum(sum(e.delta)) over(partition by a.id order by e.day) balance from public.accounts a join public.wallet_entries e on e.account_id=a.id where a.id=any(ids) group by a.id,e.day) d where balance<0) then raise exception 'Insufficient funds' using errcode='PT402'; end if;
end;
$$;
revoke all on function public.check_wallet_closings(uuid[]) from public,anon,authenticated;

create or replace function public.save_transaction(p_id uuid,p_revision integer,p_data jsonb)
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

  perform public.check_wallet_closings(array[item.account_id,prior.account_id]);
end;
$$;

create function public.post_card_operation(entry jsonb) returns void language plpgsql security definer set search_path='' as $$
declare
 op public.card_operations; today date;
begin
 op.user_id:=auth.uid();
 select (now() at time zone timezone)::date into strict today from public.profiles where id=op.user_id;
 op.id:=(entry->>'id')::uuid; op.kind:=entry->>'kind';
 op.card_id:=(entry->>'card')::uuid; op.origin:=(entry->>'origin')::uuid; op.destination:=(entry->>'destination')::uuid;
 op.category_id:=(entry->>'category')::uuid; op.operation_date:=(entry->>'date')::date;
 op.description:=trim(entry->>'description'); op.original_cents:=(entry->>'original')::bigint; op.posted_cents:=(entry->>'posted')::bigint;
 op.original_currency:=(entry->>'originalCurrency')::public.account_currency; op.posted_currency:=(entry->>'postedCurrency')::public.account_currency;
 if not isfinite(op.operation_date) or op.operation_date>today then raise exception 'Invalid date'; end if;
 perform id from public.accounts where id in(op.origin,op.destination) and user_id=op.user_id order by id for update;
 if op.origin is not null and not exists(select from public.accounts where id=op.origin and user_id=op.user_id and not archived and currency=op.original_currency) then raise insufficient_privilege; end if;
 if op.destination is not null and not exists(select from public.accounts where id=op.destination and user_id=op.user_id and not archived and currency=op.posted_currency) then raise insufficient_privilege; end if;
 if op.card_id is not null then
 perform id from public.credit_cards where user_id=op.user_id and id=op.card_id for update;
 if not found then raise insufficient_privilege; end if;
 end if;
 if op.category_id is not null then
 perform id from public.categories where id=op.category_id and user_id=op.user_id and kind='expense' and not archived for share;
 if not found then raise insufficient_privilege; end if;
 end if;
 insert into public.card_operations(id,user_id,kind,origin,destination,card_id,category_id,operation_date,description,original_currency,posted_currency,original_cents,posted_cents)
 values(op.id,op.user_id,op.kind,op.origin,op.destination,op.card_id,op.category_id,op.operation_date,op.description,op.original_currency,op.posted_currency,op.original_cents,op.posted_cents);
 perform public.check_wallet_closings(array[op.origin,op.destination]);
 if op.kind='payment' and exists(select from (select sum(sum(case kind when 'purchase' then posted_cents else -posted_cents end)) over(order by operation_date) as debt from public.card_operations where card_id=op.card_id and posted_currency=op.posted_currency group by operation_date) d where debt<0) then raise exception 'Payment exceeds debt' using errcode='PT422'; end if;
end;
$$;
revoke all on function public.post_card_operation(jsonb) from public,anon;
grant execute on function public.post_card_operation(jsonb) to authenticated;

create function public.card_workspace() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object(
'today',(select (now() at time zone timezone)::date from public.profiles where id=auth.uid()),
'cards',coalesce((select jsonb_agg(to_jsonb(c)-'user_id' order by name,id) from (select c.*,
coalesce(sum(case o.kind when 'purchase' then o.posted_cents else -o.posted_cents end) filter(where o.posted_currency='USD'),0)::text usd,
coalesce(sum(case o.kind when 'purchase' then o.posted_cents else -o.posted_cents end) filter(where o.posted_currency='NIO'),0)::text nio
from public.credit_cards c left join public.card_operations o on o.card_id=c.id group by c.id)c),'[]'),
'accounts',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'currency',currency,'archived',archived) order by name,id) from public.accounts),'[]'),
'categories',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name) order by name,id) from public.categories where kind='expense' and not archived),'[]'),
'operations',coalesce((select jsonb_agg(to_jsonb(o)-'user_id' order by operation_date desc,created_at desc,id) from public.card_operations o),'[]'));
$$;
revoke all on function public.card_workspace() from public,anon;
grant execute on function public.card_workspace() to authenticated;
commit;
