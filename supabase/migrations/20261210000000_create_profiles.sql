begin;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  default_currency text not null default 'NIO',
  locale text not null default 'es-NI',
  timezone text not null default 'America/Managua',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_valid check (
    display_name is null or (
      char_length(display_name) between 1 and 80
      and display_name = regexp_replace(display_name, '^[[:space:]]+|[[:space:]]+$', '', 'g')
    )
  ),
  constraint profiles_currency_supported check (default_currency in ('NIO', 'USD')),
  constraint profiles_locale_supported check (locale in ('es-NI', 'en-US'))
);

comment on table public.profiles is 'App profile linked one-to-one to Supabase Auth; no credentials or financial balances.';
comment on column public.profiles.default_currency is 'Preference for new accounts/reports; changing it does not convert historical amounts.';

alter table public.profiles enable row level security;

-- RLS restricts rows; column grants protect identity and database-managed dates.
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, default_currency, locale, timezone)
  on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Insert/delete are intentionally unavailable to clients: Auth owns the lifecycle.
create function public.prepare_profile()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.timezone is null or not exists (
    select 1 from pg_catalog.pg_timezone_names as zone
    where zone.name = new.timezone
      and (zone.name = 'UTC' or position('/' in zone.name) > 0)
  ) then
    raise exception 'Invalid profile timezone'
      using errcode = '23514', constraint = 'profiles_timezone_valid';
  end if;

  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    new.updated_at := clock_timestamp();
  else
    new.created_at := now();
    new.updated_at := new.created_at;
  end if;
  return new;
end;
$$;

revoke all on function public.prepare_profile() from public, anon, authenticated;

create trigger profiles_prepare_write
  before insert or update on public.profiles
  for each row execute function public.prepare_profile();

create function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
begin
  -- Metadata is untrusted. Only accept a bounded string; absent/invalid names
  -- become NULL so OAuth or incomplete metadata cannot block account creation.
  if jsonb_typeof(new.raw_user_meta_data -> 'display_name') = 'string' then
    profile_name := nullif(regexp_replace(
      new.raw_user_meta_data ->> 'display_name',
      '^[[:space:]]+|[[:space:]]+$', '', 'g'
    ), '');
    if char_length(profile_name) > 80 then
      profile_name := null;
    end if;
  end if;

  insert into public.profiles (id, display_name) values (new.id, profile_name);
  return new;
end;
$$;

revoke all on function public.handle_new_user_profile() from public, anon, authenticated;

create trigger auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

-- Existing identities receive the same safe defaults as new registrations.
insert into public.profiles (id, display_name)
select id, case when char_length(profile_name) between 1 and 80 then profile_name end
from (
  select id, case
    when jsonb_typeof(raw_user_meta_data -> 'display_name') = 'string'
    then nullif(regexp_replace(raw_user_meta_data ->> 'display_name',
      '^[[:space:]]+|[[:space:]]+$', '', 'g'), '')
  end as profile_name
  from auth.users
) as existing_users;

commit;
