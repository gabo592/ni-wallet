begin;
create type public.card_brand as enum ('visa','mastercard','amex','discover','diners','other');
alter table public.credit_cards
  add column brand public.card_brand not null default 'other',
  add column last_four text check (last_four ~ '^[0-9]{4}$');
alter table public.credit_cards alter column brand drop default;
grant insert (brand,last_four) on public.credit_cards to authenticated;
commit;
