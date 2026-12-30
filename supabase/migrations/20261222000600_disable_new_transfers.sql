begin;

-- Reject new transfers while preserving historical ledger entries.
alter table public.card_operations
  add constraint card_operations_no_new_transfers
  check (kind <> 'transfer') not valid;

commit;
