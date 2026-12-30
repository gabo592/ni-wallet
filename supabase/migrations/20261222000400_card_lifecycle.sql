begin;
alter table public.credit_cards add column deleted_at timestamptz;
alter table public.credit_cards drop constraint card_billing_dates;

create function public.set_card_deleted(card_id uuid, deleted boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.credit_cards c
     set deleted_at = case when deleted then coalesce(c.deleted_at, now()) else null end
   where c.id = card_id and c.user_id = (select auth.uid());
  return found;
end;
$$;
revoke all on function public.set_card_deleted(uuid, boolean) from public, anon;
grant execute on function public.set_card_deleted(uuid, boolean) to authenticated;

create function public.require_active_operation_card()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.card_id is not null then
    perform 1 from public.credit_cards c
     where c.id = new.card_id and c.user_id = new.user_id and c.deleted_at is null
     for update;
    if not found then raise exception 'Card unavailable' using errcode = 'PT409'; end if;
  end if;
  return new;
end;
$$;
create trigger require_active_operation_card before insert on public.card_operations
for each row execute function public.require_active_operation_card();
commit;
