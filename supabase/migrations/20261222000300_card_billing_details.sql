begin;
alter table public.credit_cards
  add column next_cutoff date,
  add column next_payment date,
  add column reported_nio_cents bigint check (reported_nio_cents between 0 and 99999999999999),
  add column reported_usd_cents bigint check (reported_usd_cents between 0 and 99999999999999),
  add constraint card_billing_dates check (next_payment >= next_cutoff);
grant insert (next_cutoff,next_payment,reported_nio_cents,reported_usd_cents) on public.credit_cards to authenticated;
grant update (name,brand,last_four,currency,limit_cents,next_cutoff,next_payment,reported_nio_cents,reported_usd_cents) on public.credit_cards to authenticated;
create policy cards_update on public.credit_cards for update to authenticated
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
commit;
