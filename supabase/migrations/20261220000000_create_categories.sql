begin;

create type public.category_kind as enum ('expense','income');
create type public.category_color as enum ('green','blue','purple','orange','pink');
create type public.category_icon as enum ('food','car','home','health','fun','salary','gift','sales','tag');

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60 and name !~ '^[[:space:]]|[[:space:]]$'),
  kind public.category_kind not null,
  icon public.category_icon not null,
  color public.category_color not null,
  archived boolean not null default false
);
create unique index categories_owner_kind_name on public.categories(user_id, kind, lower(name));

alter table public.categories enable row level security;
revoke all on public.categories from public, anon, authenticated;
grant select on public.categories to authenticated;
grant insert (id,name,kind,icon,color) on public.categories to authenticated;
grant update (name,icon,color,archived) on public.categories to authenticated;
create policy categories_read on public.categories for select to authenticated using ((select auth.uid()) = user_id);
create policy categories_create on public.categories for insert to authenticated with check ((select auth.uid()) = user_id);
create policy categories_edit on public.categories for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.seed_categories(owner_id uuid) returns void
language sql set search_path = '' as $$
  insert into public.categories(user_id,name,kind,icon,color) values
    (owner_id,'Alimentación','expense','food','orange'),
    (owner_id,'Transporte','expense','car','blue'),
    (owner_id,'Vivienda','expense','home','green'),
    (owner_id,'Salud','expense','health','pink'),
    (owner_id,'Entretenimiento','expense','fun','purple'),
    (owner_id,'Salario','income','salary','green'),
    (owner_id,'Ventas','income','sales','blue'),
    (owner_id,'Regalos','income','gift','pink');
$$;
revoke execute on function public.seed_categories(uuid) from public, anon, authenticated;

create function public.on_profile_categories() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.seed_categories(new.id);
  return new;
end;
$$;
revoke execute on function public.on_profile_categories() from public, anon, authenticated;
create trigger seed_profile_categories after insert on public.profiles
for each row execute function public.on_profile_categories();

select public.seed_categories(id) from public.profiles;
commit;
