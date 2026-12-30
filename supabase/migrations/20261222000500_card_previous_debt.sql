begin;
alter table public.credit_cards
  add column previous_nio_cents bigint check (previous_nio_cents between 0 and 99999999999999),
  add column previous_usd_cents bigint check (previous_usd_cents between 0 and 99999999999999);
grant insert (previous_nio_cents, previous_usd_cents),
      update (previous_nio_cents, previous_usd_cents) on public.credit_cards to authenticated;
commit;
