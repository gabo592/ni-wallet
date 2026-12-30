begin;

grant delete on public.monthly_budgets to authenticated;

create policy monthly_budgets_delete on public.monthly_budgets
  for delete to authenticated using ((select auth.uid()) = user_id);

commit;
