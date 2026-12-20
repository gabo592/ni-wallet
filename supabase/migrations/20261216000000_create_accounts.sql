begin;

create type public.account_currency as enum ('NIO', 'USD');
create type public.account_kind as enum ('cash', 'bank', 'savings', 'digital');
create type public.account_icon as enum ('wallet', 'bank', 'piggy', 'phone', 'coins');
create type public.account_color as enum ('green', 'blue', 'purple', 'orange', 'pink');

create table public.accounts (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60 and name !~ '^[[:space:]]|[[:space:]]$'),
  kind public.account_kind not null,
  icon public.account_icon not null,
  color public.account_color not null,
  currency public.account_currency not null,
  opening_cents bigint not null check (opening_cents between 0 and 99999999999999),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index accounts_owner_created_idx on public.accounts(user_id, created_at, id);
alter table public.accounts enable row level security;
revoke all on public.accounts from public, anon, authenticated;
grant select on public.accounts to authenticated;
grant insert (id, name, kind, icon, color, currency, opening_cents) on public.accounts to authenticated;
grant update (name, kind, icon, color, archived) on public.accounts to authenticated;

create policy accounts_read on public.accounts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy accounts_create on public.accounts for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy accounts_edit on public.accounts for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

commit;
